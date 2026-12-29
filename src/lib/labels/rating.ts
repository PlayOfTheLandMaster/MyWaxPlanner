// The customer's one rating from a scanned label (step 3 of shop accounts).
// Pure, so it can be tested; label_rate() in the database is the real gate.

import { temp } from "@/lib/history/share";
import { readFeedback } from "@/lib/feedback/links";
import { CA } from "@/lib/venues/place";
import { findSkiAreas, type SkiArea } from "@/lib/venues/ski-areas";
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

/** The ski area a typed place means: picked from the list, or the only one it can be. Null keeps the words and looks up no weather. */
export function areaFor(place: string): SkiArea | null {
  const same = (s: string) => s.trim().toLowerCase() === place.trim().toLowerCase();
  const picked = SKI_AREAS_CANADA.find((a) => same(placeLabel(a)) || same(`${a.name}, ${CA[a.province]}`));
  if (picked) return picked;
  const found = findSkiAreas([place]);
  return found.length === 1 ? found[0] : null;
}

export type RatingInput = { glide: number; grip: number | null; comment: string | null; skiedOn: string | null; place: string | null };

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
  return { ...r, skiedOn: day || null, place: place || null };
}

/** "Rated by the customer. Skied Saturday 2 January 2027 at Canmore Nordic Centre, AB. −6 °C air at noon." */
export function ratedLine(r: LabelRating): string {
  const skied = [r.skied_on && labelDay(`${r.skied_on}T12:00:00Z`, "UTC"), r.place && `at ${r.place}`].filter(Boolean).join(" ");
  const air = num(r.air_temp_c);
  const snow = num(r.snow_temp_c);
  return [
    "Rated by the customer.",
    skied && `Skied ${skied}.`,
    air !== null && `${temp(air)} air at noon${snow !== null ? `, snow about ${temp(snow)}` : ""}.`,
  ]
    .filter(Boolean)
    .join(" ");
}
