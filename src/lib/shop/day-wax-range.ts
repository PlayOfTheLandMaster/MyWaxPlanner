// Whether today's wax still suits the temperature, after it is refreshed (the
// owner's request, 30 December 2026). The planner's own rule for which range
// and which temperature to compare; it only says so, and never changes a wax.

import { formatRange } from "@/lib/catalogue/labels";
import { temp } from "@/lib/history/share";
import { TEMP_CRITICAL, temperatureBasis, type Candidate, type Conditions } from "@/lib/recommend/engine";
import type { DayPlace } from "./day-wax";

/** The columns temperatureBasis reads. */
export const RANGE_COLUMNS =
  "temp_min_c, temp_max_c, old_temp_min_c, old_temp_max_c, published_temp_min_c, published_temp_max_c, old_published_temp_min_c, old_published_temp_max_c, brand:brands!inner (temperature_basis)";
export type RangeRow = Pick<Candidate, "temp_min_c" | "temp_max_c" | "published_temp_min_c" | "published_temp_max_c" | "old_temp_min_c" | "old_temp_max_c" | "old_published_temp_min_c" | "old_published_temp_max_c"> & { brand: { temperature_basis: string } };

/** "is made for −2 to −8 °C, and the air is −12 °C", or null when it suits, or nobody can say. A base wax is not judged on the day. */
export function outOfRange(role: string, wax: RangeRow, place: DayPlace): string | null {
  if (place.air === null || !place.snow || !TEMP_CRITICAL.includes(role)) return null;
  const { snow } = place;
  const b = temperatureBasis(wax as unknown as Candidate, { air_temp_c: place.air, snow_temp_c: snow.snow_temp_c, snow_temp_estimated: !snow.measured, snow_type: snow.snow_type } as Conditions);
  if (!b) return null;
  const [min, max] = [b.range.temp_min_c, b.range.temp_max_c].map((n) => (n === null ? null : Number(n)));
  if ((min === null || b.t >= min) && (max === null || b.t <= max)) return null;
  return `is made for ${formatRange(min, max)}, and the ${b.basis} is ${temp(b.t)}`;
}
