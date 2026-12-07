// Where a session is in its day: Plan → Wax → Ski → Rate → done. Pure, so
// the session page and Today agree and it can be tested.

export type Stage = "wax" | "ski" | "rate" | "done";

/** How long a session is assumed to last before it is time to rate it (Today uses the same). */
export const SKI_HOURS = 3;

export function stageOf(
  s: { status: "planned" | "completed"; occurred_at: string; waxed_at?: string | null; done_at?: string | null; awaiting_ski?: boolean | null },
  now: Date,
): Stage {
  if (s.status === "completed") return "done";
  // Marked "Done" (skied, not rated yet): rating is all that is left.
  if (s.done_at) return "rate";
  // Waxed, not skied on yet: its date is the waxing, so the clock says nothing
  // about skiing; it stays at Ski until Skied today gives it a day.
  if (s.awaiting_ski) return "ski";
  const start = Date.parse(s.occurred_at);
  // Waxed already ("I'm Done Waxing"): next is skiing, even before the start time.
  if (Number.isNaN(start) || now.getTime() < start) return s.waxed_at ? "ski" : "wax";
  if (now.getTime() < start + SKI_HOURS * 3600_000) return "ski";
  return "rate";
}

export const STAGES: { key: Exclude<Stage, "done">; label: string }[] = [
  { key: "wax", label: "Wax" },
  { key: "ski", label: "Ski" },
  { key: "rate", label: "Rate" },
];

/**
 * How many sessions under way are at Rate: skied (Done Skiing, or past the
 * clock) and not rated. Today names the count (the workflow review): an
 * unrated session waits on the Sessions tab for ever, and the suggestions
 * learn only from ratings. Planned sessions only; the caller reads those.
 */
export function waitingForRating(
  rows: { occurred_at: string; waxed_at?: string | null; done_at?: string | null; awaiting_ski?: boolean | null }[],
  now: Date,
): number {
  return rows.filter((r) => stageOf({ status: "planned", ...r }, now) === "rate").length;
}

/**
 * "Rate the next one" after a rating is saved (the workflow review, item 15):
 * which session waiting for a rating to offer. Those from `day` (the day of
 * the one just rated, as 2026-12-07) come first, then older days; earliest
 * first within each. Everyone the account waxes for, as Today's reminder
 * counts them. `dayOf` turns a moment into a day in the reader's zone.
 */
export function nextToRate<T extends { id: string; occurred_at: string; waxed_at?: string | null; done_at?: string | null; awaiting_ski?: boolean | null }>(
  rows: T[],
  day: string | null,
  dayOf: (iso: string) => string,
  now: Date,
): T | null {
  const waiting = rows
    .filter((r) => stageOf({ status: "planned", ...r }, now) === "rate")
    .sort((a, b) => Date.parse(a.occurred_at) - Date.parse(b.occurred_at));
  return (day ? waiting.find((r) => dayOf(r.occurred_at) === day) : undefined) ?? waiting[0] ?? null;
}
