import type { InsightSession } from "./insights";

/** A customer's rating from the label, with that day's air: looked up from the day and the place, or typed by them (then with no snow). */
export type CustomerDay = { skied_on: string | null; place: string | null; air_temp_c: number | null; snow_temp_c: number | null };

/**
 * A shop's wax job has no day or weather of its own; its customer's rating has. Insights reads those in
 * place of what is missing, never over what the job already has. Pure, so it is tested.
 */
export function withCustomerDay<S extends Pick<InsightSession, "air_temp_c" | "snow_temp_c" | "venue_name" | "occurred_at">>(s: S, day: CustomerDay | undefined): S {
  if (!day || day.air_temp_c === null || s.air_temp_c != null) return s;
  return {
    ...s,
    air_temp_c: day.air_temp_c,
    snow_temp_c: s.snow_temp_c ?? day.snow_temp_c,
    // "Canmore Nordic Centre, AB" is the venue "Canmore Nordic Centre", or one place would be two.
    venue_name: s.venue_name ?? day.place?.replace(/, [A-Z]{2}$/, "") ?? null,
    occurred_at: day.skied_on ? `${day.skied_on}T12:00:00Z` : s.occurred_at,
  };
}
