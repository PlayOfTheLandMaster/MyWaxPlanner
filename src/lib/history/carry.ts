// Skiing on a wax job again on a later day, without re-waxing (the owner's
// idea). Each day is its own session with that day's conditions and rating,
// linked to the original wax job (carried_from) and numbered (carry_day: 2 for
// the second day). Pure, so it can be tested; the action reads and writes.

import { copyPayload, type CopySource } from "./copy";

/** Past this many days on one wax job, the app suggests re-waxing. */
export const REWAX_AFTER_DAYS = 5;
/** A glide, grip or Lasted rating at or under this suggests re-waxing too (Lasted: the workflow review, item 17). */
export const REWAX_AT_RATING = 2;
/** How far back Record a ski on previously waxed skis looks for a wax job (the owner's call: 30 days since 22 December 2026; it was 10). */
export const CARRY_WINDOW_DAYS = 30;

/** The words for the nth ski on one pair today (2 → "second"). */
export function skiOrdinal(n: number): string {
  return ["first", "second", "third", "fourth", "fifth"][n - 1] ?? `${n}th`;
}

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
  return rewaxReason(day, lastRatings) !== null;
}

/**
 * Why re-waxing is suggested, in words, or null when it is not. Names only
 * the reason that applies (the owner's request, 22 December 2026: one line
 * giving both read as if a wax skied once were past day 5). `lastRatings` is
 * glide, grip, Lasted, in that order.
 */
export function rewaxReason(day: number, lastRatings: (number | null)[]): string | null {
  const names = ["glide", "grip", "Lasted"];
  const low = lastRatings
    .map((r, i) => (typeof r === "number" && r <= REWAX_AT_RATING ? `${names[i]} rating was ${r}/5` : null))
    .filter((x): x is string => x !== null);
  if (low.length) return `your last ${low.join(" and ")}.`;
  if (day > REWAX_AFTER_DAYS) return `this would be day ${day} on the same wax.`;
  return null;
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

/** A finished session, as Record a ski on previously waxed skis reads it (wax_session_list). */
export type CarryRow = {
  id: string;
  occurred_at: string;
  ski_id: string | null;
  ski_name: string | null;
  skier_id: string | null;
  skier_name: string | null;
  waxes: string;
  glide_rating: number | null;
  grip_rating: number | null;
  /** Lasted, 1 to 5: a wax that wore out fast is re-waxed sooner. */
  durability_rating?: number | null;
  carried_from: string | null;
  carry_day: number | null;
};

/** One pair of one skier: the unit a later day carries on. */
export function pairKey(r: { skier_id: string | null; ski_id: string | null }): string {
  return `${r.skier_id ?? "me"}|${r.ski_id ?? "none"}`;
}

/**
 * `again` counts the rated sessions the pair already has today: 1 or more
 * makes the card a second (third…) ski today on the same wax (the owner's
 * request, 22 December 2026), not a later day of its own.
 */
export type CarryPair = { row: CarryRow; nextDay: number; rewax: boolean; rewaxWhy: string | null; again: number };
export type CarryGroup = { skierId: string | null; name: string; pairs: CarryPair[] };

/**
 * Each pair's latest finished wax job from the window, grouped by skier: the
 * account holder first, then skiers A–Z, pairs A–Z ("Skis not chosen" last).
 * A pair skied and rated earlier today is offered again, as a second ski today
 * (`again`). `busyToday` holds the pairs (`pairKey`) with a session today not
 * rated yet, so a pair is not offered a second day 3 beside an unrated one, and
 * a double tap cannot make two. The
 * newest row of a pair may itself be a later day; it carries on from the same
 * original wax job. `daysOf` gives the days already skied on each original.
 */
export function carryGroups(
  rows: CarryRow[],
  isToday: (iso: string) => boolean,
  daysOf: Map<string, (number | null)[]>,
  me: string,
  busyToday: Set<string> = new Set(),
): CarryGroup[] {
  const latest = new Map<string, CarryRow>();
  const todays = new Map<string, number>();
  for (const r of rows) if (isToday(r.occurred_at)) todays.set(pairKey(r), (todays.get(pairKey(r)) ?? 0) + 1);
  for (const r of [...rows].sort((a, b) => b.occurred_at.localeCompare(a.occurred_at))) {
    const key = pairKey(r);
    if (!latest.has(key)) latest.set(key, r);
  }
  const groups = new Map<string, CarryGroup>();
  for (const r of latest.values()) {
    if (busyToday.has(pairKey(r)) || !r.waxes) continue;
    const next = nextDay(daysOf.get(rootOf(r)) ?? []);
    const why = rewaxReason(next, [r.glide_rating, r.grip_rating, r.durability_rating ?? null]);
    const key = r.skier_id ?? "me";
    const g = groups.get(key) ?? { skierId: r.skier_id, name: r.skier_id ? (r.skier_name ?? "A skier") : me, pairs: [] };
    g.pairs.push({ row: r, nextDay: next, rewax: why !== null, rewaxWhy: why, again: todays.get(pairKey(r)) ?? 0 });
    groups.set(key, g);
  }
  const byName = (a: CarryPair, b: CarryPair) =>
    a.row.ski_name === null ? 1 : b.row.ski_name === null ? -1 : a.row.ski_name.localeCompare(b.row.ski_name);
  return [...groups.values()]
    .map((g) => ({ ...g, pairs: g.pairs.sort(byName) }))
    .sort((a, b) => (a.skierId === null ? -1 : b.skierId === null ? 1 : a.name.localeCompare(b.name)));
}

export type CarryRefusal = { reason: "rewaxed" } | { reason: "today"; sessionId: string };

/**
 * Whether a later day may still be made on a wax job (`rootId`, waxed at
 * `rootAt`), given every session on the same pair since then (`pairRows`).
 * Refused when the pair was waxed afresh after it (that wax is no longer on
 * the skis: the owner made a "Day 2" of a 29 November wax on skis re-waxed on
 * 4 December), or when the pair already has a session today (returned, to
 * open instead). A session today that is already rated (`status`
 * completed) does not refuse: a second ski the same day is its own session
 * (the owner's request, 22 December 2026). Null means allowed. For a day
 * recorded afterwards, `isToday` means that day and `until` is its start: a
 * re-wax after it does not count, as the old wax was still on the skis that
 * day, and any session that day refuses, rated or not.
 */
export function carryRefusal(
  rootId: string,
  rootAt: string,
  pairRows: { id: string; occurred_at: string; carried_from: string | null; status?: string }[],
  isToday: (iso: string) => boolean,
  until?: string,
): CarryRefusal | null {
  const today = pairRows.find((r) => isToday(r.occurred_at) && (until !== undefined || r.status !== "completed"));
  if (today) return { reason: "today", sessionId: today.id };
  const before = (iso: string) => until === undefined || Date.parse(iso) < Date.parse(until);
  if (pairRows.some((r) => r.id !== rootId && r.carried_from === null && r.occurred_at > rootAt && before(r.occurred_at))) return { reason: "rewaxed" };
  return null;
}

/**
 * Whether a session made by picking a pair on Record a ski on previously waxed skis
 * can still be undone: under way, not done skiing, and either a later day
 * (`carry_day`) or a wax job waxed for a future ski that "Skied today"
 * started (waxed on an earlier day than its session, at least 12 hours before).
 */
export function undoable(s: {
  status: string;
  done_at: string | null;
  carry_day: number | null;
  awaiting_ski: boolean;
  waxed_at: string | null;
  occurred_at: string;
}): boolean {
  if (s.status !== "planned" || s.done_at !== null || s.awaiting_ski) return false;
  if (s.carry_day !== null) return true;
  return s.waxed_at !== null && Date.parse(s.occurred_at) - Date.parse(s.waxed_at) >= 12 * 3_600_000;
}
