"use server";

import { createClient } from "@/lib/supabase/server";
import { dayInZone, isLabelCode, type LabelView } from "@/lib/labels/view";
import { NOON, areaFor, readRating } from "@/lib/labels/rating";
import { ForecastError, fetchHours, forecastUrl, hoursOf, isOpenMeteo, summarise } from "@/lib/weather/forecast";
import { findSkiAreas } from "@/lib/venues/ski-areas";
import { findTown, type Town } from "@/lib/venues/town";

// Anyone holding the skis may send this, with no account. label_rate() checks
// the code, the once and who is asking; this reads the form, and looks up the weather it shows.

export type RateState = {
  error?: string;
  sent?: boolean;
  /** Rated already, or the label is gone. */
  closed?: "done" | "missing";
};

/** What the weather on a day at a place came to. `ask`: Open-Meteo refused the server, so the phone asks this address and sends the reply back. */
export type DayWeather = { air: number; snow: number; at: string } | { ask: string } | null;

type Weather = { air: number; snow: number };

/** That day's weather about noon, or null: a rating is worth keeping without it. */
async function weatherAt(area: Town, day: string, reply: string | null): Promise<Weather | null | { ask: string }> {
  const venue = { id: "", name: area.name, latitude: area.latitude, longitude: area.longitude, elevation_m: area.elevation_m };
  const back = (Date.now() - Date.parse(`${day}T00:00:00Z`)) / 86_400_000 + 2;
  // As far back as the weather service keeps.
  if (back > 90) return null;
  try {
    let data;
    if (reply !== null) {
      // A stranger's phone could send anything: only the shape is checked here, and
      // the database bounds the two figures. It can only ever mark this one rating.
      data = JSON.parse(reply);
      if (!isOpenMeteo(data)) return null;
    } else {
      data = (await fetchHours(venue, back)).data;
    }
    const w = summarise(hoursOf(data), venue, data, `${day}T${NOON}`, 1);
    return { air: w.air_temp_c, snow: Math.min(0, w.snow_temp_c) };
  } catch (e) {
    if (reply === null && e instanceof ForecastError && e.refused) return { ask: forecastUrl(venue, back) };
    return null;
  }
}

/**
 * That day's noon temperature, shown while the customer fills in the page: at a ski area on our list, else at
 * the town they name. Only for a label still open to rating, or its own shop's preview, so it is no weather service for strangers. Never
 * an error: they can type it.
 */
export async function lookUpDay(code: string, place: string, day: string, reply: string | null = null): Promise<DayWeather> {
  if (!isLabelCode(code) || !/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(`${day}T00:00:00Z`))) return null;
  if (Date.parse(`${day}T00:00:00Z`) > Date.now() + 86_400_000) return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("label_view", { p_code: code });
  const v = data as LabelView | null;
  // The shop's preview looks it up too, on a wax already rated as well.
  if (v?.rating !== "open" && !v?.mine) return null;
  const typed = String(place).trim().slice(0, 120);
  const listed = areaFor(typed);
  // Several listed places in different towns: which one is theirs to say.
  if (!listed && findSkiAreas([typed]).length > 0) return null;
  const area: Town | null = listed ? { name: listed.name, latitude: listed.latitude, longitude: listed.longitude, elevation_m: null } : await findTown(typed);
  if (!area) return null;
  const w = await weatherAt(area, day, reply);
  return w && "air" in w ? { ...w, at: area.name } : w;
}

export async function rateFirstDay(code: string, form: FormData): Promise<RateState> {
  if (!isLabelCode(code)) return { closed: "missing" };
  // The visitor's own session when there is one, so the shop itself is refused.
  const supabase = await createClient();
  const { data: view, error: viewError } = await supabase.rpc("label_view", { p_code: code });
  if (viewError) return { error: "Could not send it. Check the connection and try again." };
  const v = view as LabelView | null;
  if (!v) return { closed: "missing" };
  // Left open while the skis went back to the shop: this answer is about the wax before.
  if ((v.waxed_at ?? "") !== String(form.get("waxed_at") ?? "")) return { error: "These skis have been waxed again since you opened this page. Scan the label again to rate the new wax." };
  if (v.rating === "done") return { closed: "done" };

  // The phone's own day, never more than a day from the server's.
  const now = Date.now();
  const sent = String(form.get("today") ?? "");
  const near = [-1, 0, 1].map((d) => new Date(now + d * 86_400_000).toISOString().slice(0, 10));
  const today = near.includes(sent) ? sent : near[1];
  const r = readRating(form, v.asks_grip, v.waxed_at ? dayInZone(v.waxed_at, v.time_zone) : null, today);
  if ("error" in r) return { error: r.error };

  const { data, error } = await supabase.rpc("label_rate", {
    p_code: code,
    p_glide: r.glide,
    p_grip: r.grip,
    p_comment: r.comment,
    p_skied_on: r.skiedOn,
    p_place: r.place,
    p_air: r.air,
    p_snow: r.snow,
  });
  if (error) return { error: "Could not send it. Check the connection and try again." };
  if (data === "saved") return { sent: true };
  if (data === "done") return { closed: "done" };
  if (data === "missing") return { closed: "missing" };
  if (data === "own") return { error: "This is your own label. The rating is your customer's to give." };
  if (data === "off") return { error: "This label does not take a rating." };
  return { error: "Something could not be read. Check the numbers and the day, then send again." };
}
