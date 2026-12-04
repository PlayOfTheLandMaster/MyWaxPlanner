// Skiing on a wax job again on a later day, without re-waxing (the owner's
// idea). Each day is its own session with that day's conditions and rating,
// linked to the original wax job (carried_from) and numbered (carry_day: 2 for
// the second day). Pure, so it can be tested; the action reads and writes.

import { copyPayload, type CopySource } from "./copy";

/** Past this many days on one wax job, the app suggests re-waxing. */
export const REWAX_AFTER_DAYS = 5;
/** A glide (or grip) rating at or under this suggests re-waxing too. */
export const REWAX_AT_RATING = 2;
/** How far back Today looks for a wax job to carry on from. */
export const CARRY_WINDOW_DAYS = 7;

/** The original wax job a day carries on from: itself, unless it is already a later day. */
export function rootOf(s: { id: string; carried_from: string | null }): string {
  return s.carried_from ?? s.id;
}

/** The next day's number, given the days already skied on the wax job (the original is day 1). */
export function nextDay(existing: (number | null)[]): number {
  return Math.max(1, ...existing.filter((d): d is number => typeof d === "number")) + 1;
}

/** Whether the app should suggest re-waxing before skiing on this wax job again. */
export function rewaxAdvised(day: number, lastRatings: (number | null)[]): boolean {
  return day > REWAX_AFTER_DAYS || lastRatings.some((r) => typeof r === "number" && r <= REWAX_AT_RATING);
}

/**
 * The new day's session, as the save function takes it: the same waxes and
 * skis, today's date and venue, nothing of the first day's event, rating or
 * observed conditions (those belong to that day).
 */
export function carryPayload(src: CopySource & { ski_id: string | null }, venueId: string | null, now: Date) {
  const p = copyPayload({ ...src, status: "completed" }, src.ski_id as string, now);
  return {
    session: {
      ...p.session,
      occurred_at: now.toISOString(),
      venue_id: venueId ?? src.venue_id,
      event_name: null,
      event_distance_km: null,
      // Today's forecast is saved by the action; the first day's is not this day's.
      forecast_conditions_id: null as string | null,
    },
    layers: p.layers,
  };
}
