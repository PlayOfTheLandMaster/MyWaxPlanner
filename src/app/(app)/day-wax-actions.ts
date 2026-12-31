"use server";

import { refresh } from "next/cache";
import { draftFromWindow } from "@/lib/history/record";
import { loadFormOptions } from "@/lib/history/load";
import type { Zone } from "@/lib/history/vocab";
import { headlines } from "@/lib/recommend/headline";
import { buildRecommendation, draftConditions } from "@/lib/recommend/load";
import { readerTimeZone } from "@/lib/reader-zone";
import { loadShop } from "@/lib/shop/load";
import { dayLayers, inUse, jobStart, MAX_DAY_LAYERS, readDayWax, skiStart, stillInBox, type DayPlace, type DayWax, type DayWhen, type JobStart } from "@/lib/shop/day-wax";
import { suggestionFor, type LayerSuggestion } from "@/lib/shop/wax-job";
import { readSnowForm } from "@/lib/snow/check";
import { createClient } from "@/lib/supabase/server";
import { dayIn } from "@/lib/venues/today";
import { forecastable, loadVenues } from "@/lib/venues/load";
import type { ForecastWindow } from "@/lib/weather/forecast";
import { forecastFor } from "@/lib/weather/window";

/** `snow`: the refusal is about the snow questions, so they are opened. */
export type DayWaxState = { error?: string; snow?: boolean; /** The weather service refused the server: this device asks instead (DeviceForecast). */ deviceUrl?: string; /** From Use the last one again: what a wax job already open begins with. */ start?: JobStart };
export type DayForecast = { window: ForecastWindow; error?: undefined; deviceUrl?: undefined } | { window?: undefined; error: string; deviceUrl?: string };

const NOT_SAVED = "Today's wax was not saved. Check the connection and try again.";
// As a plan does: the hours a skier is out, for the coldest and warmest air.
const HOURS = 4;

type Waxes = Awaited<ReturnType<typeof loadFormOptions>>["waxes"];
type Refusal = { error: string; snow?: boolean; deviceUrl?: string };

async function write(change: (now: DayWax | null, waxes: Waxes) => Promise<DayWax | Refusal>): Promise<DayWaxState> {
  try {
    const shop = await loadShop();
    if (!shop?.org) return { error: "Add your shop first." };
    const supabase = await createClient();
    const { waxes } = await loadFormOptions(supabase);
    const day_wax = await change(readDayWax(shop.org.day_wax), waxes);
    if ("error" in day_wax) return day_wax;
    // A refused update is not an error, so ask for the row back.
    const { data, error } = await supabase.from("organizations").update({ day_wax }).eq("id", shop.org.id).select("id");
    if (error || !data?.length) return { error: NOT_SAVED };
    if (day_wax.place) {
      // Where Set Today's Wax starts next time today, as a location added from it does.
      const { data: auth } = await supabase.auth.getUser();
      const day = dayIn(new Date(), await readerTimeZone());
      if (auth.user) await supabase.from("profiles").update({ current_venue: { venue_id: day_wax.place.venue_id, day } }).eq("id", auth.user.id);
    }
  } catch {
    return { error: NOT_SAVED };
  }
  refresh();
  return {};
}

const readWhen = (v: unknown): DayWhen => (v === "tomorrow" ? "tomorrow" : "today");

/** The forecast for the hours most customers will ski (skiStart), at a venue the shop can see. */
export async function dayForecast(venueId: string, when: string): Promise<DayForecast> {
  const supabase = await createClient();
  const venue = (await loadVenues(supabase, { includeHidden: true })).find((v) => v.id === venueId);
  if (!venue || !forecastable(venue)) return { error: "That location has no forecast. Choose another." };
  // The first says what time it is there; the second is the same forecast at other hours.
  const now = await forecastFor(venue, { hours: HOURS });
  if (!now.window) return { error: now.error, deviceUrl: now.deviceUrl };
  const start = skiStart(now, readWhen(when));
  if (start.date === now.date && start.time === now.time) return { window: now.window };
  const r = await forecastFor(venue, { ...start, hours: HOURS });
  return r.window ? { window: r.window } : { error: r.error, deviceUrl: r.deviceUrl };
}

/** A place with the forecast's own estimate of the snow, or by itself when there is no forecast. */
function placeAt(where: Pick<DayPlace, "venue" | "venue_id" | "when">, w: ForecastWindow | undefined): DayPlace {
  const { venue, venue_id, when } = where;
  if (!w) return { venue, venue_id, when, air: null, snow: null, read_at: null, corrected: false };
  const read_at = new Date().toISOString();
  const snow = { day: w.start.slice(0, 10), venue_id, snow_temp_c: w.snow_temp_c, snow_humidity_band: w.snow_humidity_band, snow_type: w.snow_type, track: null, measured: false, checked_at: read_at };
  return { venue, venue_id, when, air: w.air_temp_c, snow, read_at, corrected: false };
}

/**
 * The place, the forecast and the snow in the form: null when no location was
 * chosen. Saved before the forecast came to the screen, it is read here; with
 * none at all the place is still kept (it was once dropped, and nothing said so).
 */
async function readPlaceForm(form: FormData): Promise<{ place: DayPlace; window?: ForecastWindow } | Refusal | null> {
  const venueId = String(form.get("venue_id") ?? "");
  if (!venueId) return null;
  const when = readWhen(form.get("when"));
  const venue = (await loadVenues(await createClient(), { includeHidden: true })).find((v) => v.id === venueId);
  if (!venue) return { error: "That location is no longer in your list. Choose another." };
  const { window } = await dayForecast(venueId, when);
  if (!window || form.get("snow_type") === null) return { place: placeAt({ venue: venue.name, venue_id: venueId, when }, window), window };
  const snow = readSnowForm(form, { venue_id: venueId, day: window.start.slice(0, 10) }, new Date());
  if ("error" in snow) return { error: snow.error, snow: true };
  const c = snow.check;
  const corrected = c.measured || c.track !== null || c.snow_type !== window.snow_type || c.snow_humidity_band !== window.snow_humidity_band;
  return { place: { read_at: c.checked_at, corrected, venue: venue.name, venue_id: venueId, when, air: window.air_temp_c, snow: snow.check }, window };
}

/** Set Today's Wax, or Change: the waxes picked, checked against the shop's own box, and what they were picked for. */
export async function setDayWax(form: FormData): Promise<DayWaxState> {
  const picked = (name: string) => form.getAll(name).filter((v): v is string => typeof v === "string" && v !== "");
  const [glide, grip] = [picked("glide"), picked("grip")];
  return write(async (_, waxes) => {
    if (glide.length + grip.length === 0) return { error: "Choose a wax first." };
    if (glide.length + grip.length > MAX_DAY_LAYERS) return { error: `At most ${MAX_DAY_LAYERS} layers.` };
    const layers = dayLayers(glide, grip, waxes);
    if (layers.length < glide.length + grip.length) return { error: "One of those waxes is no longer in your wax box. Choose another." };
    const at = await readPlaceForm(form);
    if (at && "error" in at) return at;
    return { set_at: new Date().toISOString(), cleared: false, layers, place: at?.place ?? null };
  });
}

/** Clear keeps the waxes, so Use the last one again can bring them back. */
export async function clearDayWax(): Promise<DayWaxState> {
  return write(async (now) => (now ? { ...now, cleared: true } : { error: "There is no wax to clear." }));
}

/** The last waxes and location again, with today's forecast: yesterday's temperature would be wrong on today's labels. */
export async function repeatDayWax(): Promise<DayWaxState> {
  let start: JobStart | undefined;
  const r = await write(async (now, waxes) => {
    const layers = stillInBox(now, waxes);
    if (!now || layers.length === 0) return { error: "Those waxes are no longer in your wax box." };
    const place = now.place && placeAt(now.place, (await dayForecast(now.place.venue_id, now.place.when)).window);
    const day: DayWax = { set_at: new Date().toISOString(), cleared: false, layers, place };
    start = jobStart(day, waxes);
    return day;
  });
  return r.error ? r : { start };
}

/**
 * The forecast again for the place set, from now on (the owner's request, 30
 * December 2026). The waxes stay, and so does snow corrected by hand; wax jobs
 * already started keep their own temperature. With no answer nothing changes.
 */
export async function refreshDayWax(): Promise<DayWaxState> {
  const tz = await readerTimeZone();
  return write(async (now) => {
    if (!now?.place || !inUse(now, new Date(), tz)) return { error: "Set today's wax first." };
    const { place } = now;
    const { window, deviceUrl } = await dayForecast(place.venue_id, place.when);
    if (!window) return { error: `The forecast could not be read${place.air === null ? "" : ", so the temperature is still the earlier one"}. Try again in a moment.`, deviceUrl };
    const next = placeAt(place, window);
    return { ...now, place: place.corrected && place.snow ? { ...next, snow: { ...place.snow, day: window.start.slice(0, 10) }, corrected: true } : next };
  });
}

/**
 * One zone's Suggest: the planner's own lead pick for the place, forecast and
 * snow in the form, from the shop's wax box. Glide is asked for skate, as most
 * shops wax that alone; grip needs classic skis that take wax.
 */
export async function suggestDayWax(form: FormData, zone: Zone): Promise<LayerSuggestion> {
  const none = (note: string): LayerSuggestion => ({ waxId: null, note });
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return none("You are signed out. Sign in again.");
  const at = await readPlaceForm(form);
  if (!at) return none("Choose a location first.");
  if ("error" in at) return none(at.error);
  if (!at.window || at.place.air === null || !at.place.snow) return none("The forecast could not be read. Try again in a moment.");
  const conditions = await draftConditions(supabase, draftFromWindow(at.window, at.place.snow));
  if (!conditions) return none("Choose a location first.");
  const grip = zone === "grip";
  const { result } = await buildRecommendation(supabase, conditions, { technique: grip ? "classic" : "skate", gripType: grip ? "waxable" : null, mode: "recreational", family: "any", ski: null });
  const roles = grip ? ["kick", "cover"] : ["temperature"];
  const lead = headlines(result.layers).find((h) => h.zone === zone && roles.includes(h.layer.role))?.layer;
  return suggestionFor(lead ?? result.layers.find((l) => l.zone === zone && l.role === roles[0]), at.place.air);
}
