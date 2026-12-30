// The customer's one rating from a scanned label (step 3 of shop accounts).
// Pure, so it can be tested; label_rate() in the database is the real gate.

import { temp } from "@/lib/history/share";
import { readFeedback } from "@/lib/feedback/links";
import { CA } from "@/lib/venues/place";
import { areasInProvince, findSkiAreas, isProvince, type SkiArea } from "@/lib/venues/ski-areas";
import { SKI_AREAS_CANADA } from "@/lib/venues/ski-areas-canada";
import { labelDay } from "./view";

export type LabelRating = {
  glide: number;
  grip: number | null;
  comment: string | null;
  skied_on: string | null;
  place: string | null;
  air_temp_c: number | string | null;
  snow_temp_c: number | string | null;
  created_at: string;
};
export const RATING_COLUMNS = "glide, grip, comment, skied_on, place, air_temp_c, snow_temp_c, created_at";

/** A database decimal arrives as text or a number. */
export const num = (v: number | string | null) => (v === null ? null : Number(v));

/** The hour the weather is read at: the page asks for a day, not a time. */
export const NOON = "12:00";

/** How a listed ski area reads in the Where box: "Canmore Nordic Centre, AB". */
export const placeLabel = (a: SkiArea) => `${a.name}, ${a.province}`;

/** The ski area a typed place means: picked from the list, the only one it can be, or one of several in the same town, whose weather is the same. */
export function areaFor(place: string): SkiArea | null {
  const same = (s: string) => s.trim().toLowerCase() === place.trim().toLowerCase();
  const picked = SKI_AREAS_CANADA.find((a) => same(placeLabel(a)) || same(`${a.name}, ${CA[a.province]}`));
  if (picked) return picked;
  // "Quebec" is in one place's own name, but means the province.
  if (isProvince(place)) return null;
  const found = findSkiAreas([place]);
  return found.length > 0 && found.every((a) => a.town === found[0].town && a.province === found[0].province) ? found[0] : null;
}

/**
 * The listed places to offer under the Where box: those the words may mean, then every one in a province typed by
 * itself (the owner typed Yukon and nothing came up). None once one is picked.
 */
export function placeChoices(text: string): string[] {
  const t = text.trim();
  if (t.length < 2 || SKI_AREAS_CANADA.some((a) => placeLabel(a) === t)) return [];
  return [...new Set([...(t.length > 2 ? findSkiAreas([t]) : []), ...areasInProvince(t)].map(placeLabel))];
}

export type RatingInput = { glide: number; grip: number | null; comment: string | null; skiedOn: string | null; place: string | null; air: number | null; snow: number | null };

/** What the page sent, or why it cannot be saved. `today` is the customer's own day. */
export function readRating(form: FormData, asksGrip: boolean, waxedDay: string | null, today: string): RatingInput | { error: string } {
  const r = readFeedback(form, asksGrip);
  if ("error" in r) return r;
  const day = String(form.get("skied_on") ?? "").trim();
  if (day) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(`${day}T00:00:00Z`))) return { error: "That day could not be read. Pick it again, or leave it empty." };
    if (day > today) return { error: "That day has not come yet. Pick the day you skied." };
    if (waxedDay && day < waxedDay) return { error: "That is before the skis were waxed. Pick the first day you skied on this wax." };
  }
  const place = String(form.get("place") ?? "").trim().replace(/\s+/g, " ");
  if (place.length > 120) return { error: "Keep the place under 120 characters." };
  const air = readTemp(form.get("air"));
  if (air === undefined || (air !== null && (air < -60 || air > 40))) return { error: "That temperature could not be read. Use a number in °C, such as −7, or leave it empty." };
  // Sent only with a temperature the app looked up: what was typed has no snow beside it.
  const snow = air === null ? null : (readTemp(form.get("snow")) ?? null);
  return { ...r, skiedOn: day || null, place: place || null, air, snow: snow !== null && snow >= -60 && snow <= 0 ? snow : null };
}

/** A temperature as typed, a real minus sign included: null when empty, undefined when it is not a number. */
function readTemp(v: FormDataEntryValue | null): number | null | undefined {
  const t = String(v ?? "").trim().replace(/^[−–]/, "-").replace(",", ".");
  if (!t) return null;
  return /^[-+]?\d+(\.\d+)?$/.test(t) ? Math.round(Number(t) * 10) / 10 : undefined;
}

/** The days offered as buttons, none from before the waxing. `today` is the phone's own, "2026-12-29". */
export function dayChoices(waxedDay: string | null, today: string): { today: boolean; yesterday: string | null; earlier: boolean } {
  const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  return { today: true, yesterday: !waxedDay || waxedDay <= yesterday ? yesterday : null, earlier: !waxedDay || waxedDay < yesterday };
}

/** "Rated by the customer. Skied Saturday 2 January 2027 at Canmore Nordic Centre, AB. −6 °C air at noon, snow about −8 °C." A temperature with no snow beside it is the customer's own. */
export function ratedLine(r: LabelRating): string {
  const skied = [r.skied_on && labelDay(`${r.skied_on}T12:00:00Z`, "UTC"), r.place && `at ${r.place}`].filter(Boolean).join(" ");
  const air = num(r.air_temp_c);
  const snow = num(r.snow_temp_c);
  return [
    "Rated by the customer.",
    skied && `Skied ${skied}.`,
    air !== null && (snow !== null ? `${temp(air)} air at noon, snow about ${temp(snow)}.` : `About ${temp(air)}, the customer's own figure.`),
  ]
    .filter(Boolean)
    .join(" ");
}
