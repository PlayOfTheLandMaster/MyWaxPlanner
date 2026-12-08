// The admin's wax spreadsheet (Account → Wax details): what a row holds, what
// counts as missing, and reading a save. Pure, so it is tested.
import { FLUORO_STATUSES, HUMIDITY_BANDS, SNOW_TYPES, type FluoroStatus, type HumidityBand, type SnowType } from "@/lib/catalogue/vocab";
import { isIroned } from "@/lib/catalogue/ironed";

export type WaxDetails = {
  iron_temp_c: number | null;
  snow_types: SnowType[];
  humidity_bands: HumidityBand[];
  fluoro_status: FluoroStatus;
};

export type SheetRow = WaxDetails & {
  id: string;
  brand: string;
  name: string;
  category: string;
  group: string;
  form: string | null;
  range: string | null;
};

/** Which of the four details a row still lacks. Iron counts only for a wax that is ironed. */
export function missing(r: SheetRow): { iron: boolean; snow: boolean; humidity: boolean; fluoro: boolean } {
  return {
    iron: isIroned(r.category, r.form) && r.iron_temp_c === null,
    snow: r.snow_types.length === 0,
    humidity: r.humidity_bands.length === 0,
    fluoro: r.fluoro_status === "unknown", // "Does not apply" is an answer, not a gap
  };
}

export const lacksAny = (r: SheetRow) => Object.values(missing(r)).some(Boolean);

/** A save checked before it reaches the database; the database checks it again. */
export function readDetails(raw: unknown): { details: WaxDetails } | { error: string } {
  const v = (raw ?? {}) as Record<string, unknown>;
  const iron = v.iron_temp_c;
  if (iron !== null && (typeof iron !== "number" || !Number.isInteger(iron) || iron < 80 || iron > 180)) {
    return { error: "Iron temperature must be a whole number from 80 to 180 °C, or blank." };
  }
  const list = <T extends string>(x: unknown, allowed: readonly T[]): T[] | null =>
    Array.isArray(x) && x.every((s) => (allowed as readonly unknown[]).includes(s)) ? allowed.filter((a) => x.includes(a)) : null;
  const snow = list(v.snow_types, SNOW_TYPES);
  const humidity = list(v.humidity_bands, HUMIDITY_BANDS);
  const fluoro = (FLUORO_STATUSES as readonly unknown[]).includes(v.fluoro_status) ? (v.fluoro_status as FluoroStatus) : null;
  if (!snow || !humidity || !fluoro) return { error: "That change could not be read." };
  return { details: { iron_temp_c: iron as number | null, snow_types: snow, humidity_bands: humidity, fluoro_status: fluoro } };
}

/** What an iron box holds, read as a number: blank is none, anything else must be a whole number. */
export function parseIron(text: string): number | null | "bad" {
  const t = text.trim();
  if (t === "") return null;
  return /^\d+$/.test(t) ? Number(t) : "bad";
}
