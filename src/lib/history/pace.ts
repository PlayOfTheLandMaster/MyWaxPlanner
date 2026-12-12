// What the rating card reads off Strava (the owner's request, 12 December
// 2026): distance and moving time fill the existing km and hours lasted, and
// pace is its own column. A pace worked out from distance and time is not
// used: a skier stops, so elapsed pace is slower than the real one; only
// Strava's own figure is typed in. Pure, so it can be tested.

export const PACE_UNITS = ["min_km", "kmh"] as const;
export type PaceUnit = (typeof PACE_UNITS)[number];
export const PACE_UNIT_LABELS: Record<PaceUnit, string> = { min_km: "min/km", kmh: "km/h" };

/** 1:00 to 60:00 per km, which is 60 km/h down to 1 km/h; the table checks the same. */
export const PACE_MIN_S = 60;
export const PACE_MAX_S = 3600;

export type Read<T> = { value: T; error?: undefined } | { value?: undefined; error: string };

const clean = (v: FormDataEntryValue | null | undefined) => (typeof v === "string" ? v.trim().replace(",", ".") : "");

/**
 * Pace as seconds per km, whichever way it was typed. min/km: "4:35" (or
 * "4" for 4:00); km/h: "13.2". Empty is none. Stored to a tenth of a second.
 */
export function readPace(raw: FormDataEntryValue | null | undefined, unit: PaceUnit): Read<number | null> {
  const s = clean(raw);
  if (s === "") return { value: null };
  let seconds: number;
  if (unit === "min_km") {
    const m = s.match(/^(\d{1,2})(?::([0-5]\d))?$/);
    if (!m) return { error: "Type the pace as minutes:seconds per km, for example 4:35." };
    seconds = Number(m[1]) * 60 + Number(m[2] ?? 0);
  } else {
    const kmh = Number(s);
    if (!/^\d+(\.\d+)?$/.test(s) || !(kmh > 0)) return { error: "Type the speed in km/h, for example 13.2." };
    seconds = 3600 / kmh;
  }
  if (seconds < PACE_MIN_S || seconds > PACE_MAX_S) {
    return { error: unit === "min_km" ? "A pace runs from 1:00 to 60:00 per km." : "A speed runs from 1 to 60 km/h." };
  }
  return { value: Math.round(seconds * 10) / 10 };
}

/** "4:35 /km · 13.1 km/h": both ways, so either reader finds theirs. */
export function formatPace(secondsPerKm: number | null | undefined): string | null {
  if (!secondsPerKm || !Number.isFinite(secondsPerKm) || secondsPerKm <= 0) return null;
  const whole = Math.round(secondsPerKm);
  const min = Math.floor(whole / 60);
  const sec = String(whole % 60).padStart(2, "0");
  const kmh = Math.round((3600 / secondsPerKm) * 10) / 10;
  return `${min}:${sec} /km · ${kmh} km/h`;
}

/** The pace back in the box's own unit, for a rating card opened again. */
export function paceInput(secondsPerKm: number | null | undefined, unit: PaceUnit): string {
  if (!secondsPerKm) return "";
  if (unit === "kmh") return String(Math.round((3600 / secondsPerKm) * 10) / 10);
  const whole = Math.round(secondsPerKm);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/**
 * Moving time as hours, to the tenth the column keeps (six minutes). Strava
 * shows "1:25:30" or "1:25"; decimal hours ("1.4") are read too. Empty is none.
 */
export function readHours(raw: FormDataEntryValue | null | undefined): Read<number | null> {
  const s = clean(raw);
  if (s === "") return { value: null };
  let hours: number;
  const hm = s.match(/^(\d{1,3}):([0-5]\d)(?::([0-5]\d))?$/);
  if (hm) hours = Number(hm[1]) + Number(hm[2]) / 60 + Number(hm[3] ?? 0) / 3600;
  else if (/^\d+(\.\d+)?$/.test(s)) hours = Number(s);
  else return { error: "Type the time as hours:minutes, for example 1:25, or hours, for example 1.4." };
  if (hours > 500) return { error: "Hours lasted should be from 0 to 500." };
  return { value: Math.round(hours * 10) / 10 };
}

/** Distance in km, to a tenth, 0 to 2000 as Edit this record allows. Empty is none. */
export function readKm(raw: FormDataEntryValue | null | undefined): Read<number | null> {
  const s = clean(raw);
  if (s === "") return { value: null };
  const km = Number(s);
  if (!/^\d+(\.\d+)?$/.test(s) || km > 2000) return { error: "Type the distance in km, for example 21.4." };
  return { value: Math.round(km * 10) / 10 };
}
