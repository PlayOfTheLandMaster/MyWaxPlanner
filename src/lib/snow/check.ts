// Today's Skiing Conditions: the skier's own check of the snow (snowball test,
// thermometer, a look at the track), made once on Today and used by every wax
// job that day at that venue — Plan a wax session and Record a wax job alike. Stored
// on the profile as one record; a check from another day or venue is ignored.
// Pure, so it can be tested.

import { HUMIDITY_BANDS, SNOW_TYPES, type HumidityBand, type SnowType } from "@/lib/catalogue/vocab";
import { TRACKS, type Track } from "@/lib/history/vocab";

export type SnowCheck = {
  /** The venue's local date the check is for, "2026-11-17". */
  day: string;
  venue_id: string;
  snow_temp_c: number;
  snow_humidity_band: HumidityBand;
  snow_type: SnowType;
  track: Track | null;
  /**
   * True when the skier typed a snow temperature other than the forecast's
   * estimate shown on the card: a reading. Only a reading makes the engine
   * match waxes on snow (temperatureBasis); an estimate leaves them on air.
   */
  measured: boolean;
  /** When it was saved (ISO). */
  checked_at: string;
};

const oneOf = <T extends string>(list: readonly T[], v: unknown): T | null =>
  typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T) : null;

/** The stored record, or null if it is missing or damaged. */
export function readSnowCheck(v: unknown): SnowCheck | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const temp = Number(o.snow_temp_c);
  const band = oneOf(HUMIDITY_BANDS, o.snow_humidity_band);
  const type = oneOf(SNOW_TYPES, o.snow_type);
  if (typeof o.day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(o.day)) return null;
  if (typeof o.venue_id !== "string" || !Number.isFinite(temp) || temp > 0 || temp < -40 || !band || !type) return null;
  return {
    day: o.day,
    venue_id: o.venue_id,
    snow_temp_c: temp,
    snow_humidity_band: band,
    snow_type: type,
    track: oneOf(TRACKS, o.track),
    measured: o.measured === true,
    checked_at: typeof o.checked_at === "string" ? o.checked_at : "",
  };
}

/** The check, if it was made for this venue on this (venue-local) day. */
export function checkFor(check: SnowCheck | null, venueId: string, day: string): SnowCheck | null {
  return check && check.venue_id === venueId && check.day === day ? check : null;
}

/**
 * Whether a saved snow temperature is the skier's reading rather than the
 * forecast's estimate the card showed (sent along as snow_temp_estimate). A
 * page without the estimate counts as not measured.
 */
function isReading(temp: number, estimateRaw: FormDataEntryValue | null): boolean {
  const estimate = Number(String(estimateRaw ?? "").replace("−", "-"));
  if (estimateRaw === null || String(estimateRaw).trim() === "" || !Number.isFinite(estimate)) return false;
  return Math.abs(temp - estimate) >= 0.05;
}

/** The form's fields as a record to store, or an error to show. */
export function readSnowForm(
  form: FormData,
  where: { day: string; venue_id: string },
  now: Date,
): { check: SnowCheck } | { error: string } {
  const raw = String(form.get("snow_temp_c") ?? "")
    .trim()
    .replace(",", ".")
    .replace("−", "-");
  const temp = Number(raw);
  if (raw === "" || !Number.isFinite(temp)) return { error: "Enter the snow temperature, for example −6." };
  if (temp > 0 || temp < -40) return { error: "Snow temperature is 0 °C or colder, for example −6." };
  const band = oneOf(HUMIDITY_BANDS, form.get("snow_humidity_band"));
  const type = oneOf(SNOW_TYPES, form.get("snow_type"));
  if (!band) return { error: "Pick what the snowball did." };
  if (!type) return { error: "Pick the snow type." };
  return {
    check: {
      ...where,
      snow_temp_c: Math.round(temp * 10) / 10,
      snow_humidity_band: band,
      snow_type: type,
      track: oneOf(TRACKS, form.get("track")),
      measured: isReading(Math.round(temp * 10) / 10, form.get("snow_temp_estimate")),
      checked_at: now.toISOString(),
    },
  };
}

/**
 * What stops a wax job being recorded: Record a wax job starts only once
 * Today has a location and Today's Skiing Conditions for it, on this day (the
 * owner's rule). Null when it may start.
 */
export function recordBlocker(venueId: string | null, check: SnowCheck | null, day: string): "location" | "conditions" | null {
  if (!venueId) return "location";
  return checkFor(check, venueId, day) ? null : "conditions";
}

/** What Today and Record a wax job say when it is blocked. */
export const RECORD_BLOCKED: Record<"location" | "conditions", string> = {
  location: "Set today's location on Today first.",
  conditions: "Enter Today's Skiing Conditions on Today first.",
};
