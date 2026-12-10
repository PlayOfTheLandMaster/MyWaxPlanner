// A trip's feedback for one day (Part 3, step 2): every wax job of that day,
// optionally only one organization's skiers, each with where its feedback
// stands. Pure, so the choice of who gets a link is tested; the trip's
// feedback page and its action both read it, so they cannot disagree.

import { linkState } from "./links";

export type DayJob = {
  id: string;
  skier_id: string | null;
  occurred_at: string;
  waxed_at: string | null;
  awaiting_ski: boolean | null;
};
export type DayRequest = { session_id: string; token: string; created_at: string; expires_at: string; used_at: string | null };
export type DayAnswer = { session_id: string; glide: number; grip: number | null; comment: string | null; created_at: string };

export type DayRow = {
  sessionId: string;
  skierId: string;
  /** What to show, and whether Make links includes it. */
  state: "answered" | "open" | "ready" | "no-consent";
  token: string | null;
  expiresAt: string | null;
  answer: DayAnswer | null;
};

/** The days of the trip that have wax jobs, as YYYY-MM-DD in the reader's zone, earliest first. */
export function jobDays(jobs: Pick<DayJob, "occurred_at">[], dayOf: (iso: string) => string): string[] {
  return [...new Set(jobs.map((j) => dayOf(j.occurred_at)))].sort();
}

/**
 * The day's rows: a job of one of the account's skiers (never the holder's
 * own skis), waxed and not waiting for a future ski, in `org` when given.
 * An answered job is not asked again; an open link is shown, not replaced.
 */
export function dayRows(input: {
  jobs: DayJob[];
  requests: DayRequest[];
  answers: DayAnswer[];
  day: string;
  dayOf: (iso: string) => string;
  consent: (skierId: string) => boolean;
  inOrg: ((skierId: string) => boolean) | null;
  now: Date;
}): DayRow[] {
  const rows: DayRow[] = [];
  for (const j of input.jobs) {
    if (!j.skier_id || !j.waxed_at || j.awaiting_ski) continue;
    if (input.dayOf(j.occurred_at) !== input.day) continue;
    if (input.inOrg && !input.inOrg(j.skier_id)) continue;
    const answer = input.answers.filter((a) => a.session_id === j.id).sort((a, b) => b.created_at.localeCompare(a.created_at))[0] ?? null;
    const open = input.requests
      .filter((r) => r.session_id === j.id && linkState(r, input.now) === "open")
      .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
    const state: DayRow["state"] = answer ? "answered" : open ? "open" : input.consent(j.skier_id) ? "ready" : "no-consent";
    rows.push({
      sessionId: j.id,
      skierId: j.skier_id,
      state,
      token: state === "open" && open ? open.token : null,
      expiresAt: state === "open" && open ? open.expires_at : null,
      answer,
    });
  }
  return rows;
}
