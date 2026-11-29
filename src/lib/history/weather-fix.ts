/**
 * "Different", when rating a session: besides the snow questions, the air
 * temperature and wind as they really were (the owner's request). Each box
 * starts with the forecast's figure; a box left empty keeps the forecast's.
 */

export type WeatherFix = { air_temp_c?: number; wind_kmh?: number };

function read(v: FormDataEntryValue | null, what: string, min: number, max: number): number | undefined | string {
  const s = typeof v === "string" ? v.trim() : "";
  if (s === "") return undefined;
  const n = Number(s.replace(",", ".").replace(/[−–]/g, "-"));
  if (!Number.isFinite(n) || n < min || n > max) return `${what} should be a number from ${min} to ${max}.`;
  return Math.round(n * 10) / 10;
}

/** The corrected air temperature and wind, or the first one that can't be used. */
export function readWeatherFix(form: FormData): { fix: WeatherFix } | { error: string } {
  const air = read(form.get("air_temp_c"), "Air temperature", -50, 30);
  if (typeof air === "string") return { error: air };
  const wind = read(form.get("wind_kmh"), "Wind", 0, 200);
  if (typeof wind === "string") return { error: wind };
  const fix: WeatherFix = {};
  if (air !== undefined) fix.air_temp_c = air;
  if (wind !== undefined) fix.wind_kmh = wind;
  return { fix };
}
