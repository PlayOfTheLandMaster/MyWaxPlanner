import { test } from "node:test";
import assert from "node:assert/strict";
import { dayRows, jobDays, type DayJob } from "./day";

const dayOf = (iso: string) => iso.slice(0, 10);
const job = (id: string, skier: string | null, day: string, extra: Partial<DayJob> = {}): DayJob => ({
  id,
  skier_id: skier,
  occurred_at: `${day}T18:00:00Z`,
  waxed_at: `${day}T15:00:00Z`,
  awaiting_ski: false,
  ...extra,
});
const now = new Date("2026-12-10T20:00:00Z");
const base = { requests: [], answers: [], dayOf, consent: () => true, inOrg: null, now };

test("the trip's days with jobs, earliest first, once each", () => {
  assert.deepEqual(jobDays([job("a", "k", "2026-12-10"), job("b", "k", "2026-12-09"), job("c", "j", "2026-12-10")], dayOf), [
    "2026-12-09",
    "2026-12-10",
  ]);
});

test("only that day's waxed jobs of the account's skiers", () => {
  const rows = dayRows({
    ...base,
    day: "2026-12-10",
    jobs: [
      job("a", "anna", "2026-12-10"),
      job("b", "ben", "2026-12-09"),
      job("me", null, "2026-12-10"),
      job("w", "cleo", "2026-12-10", { waxed_at: null }),
      job("f", "dan", "2026-12-10", { awaiting_ski: true }),
    ],
  });
  assert.deepEqual(
    rows.map((r) => r.sessionId),
    ["a"],
  );
});

test("one organization's skiers only, when one is picked", () => {
  const rows = dayRows({
    ...base,
    day: "2026-12-10",
    jobs: [job("a", "anna", "2026-12-10"), job("b", "ben", "2026-12-10")],
    inOrg: (k) => k === "ben",
  });
  assert.deepEqual(
    rows.map((r) => r.skierId),
    ["ben"],
  );
});

test("answered, open, ready or no consent", () => {
  const rows = dayRows({
    ...base,
    day: "2026-12-10",
    jobs: [job("a", "anna", "2026-12-10"), job("b", "ben", "2026-12-10"), job("c", "cleo", "2026-12-10"), job("d", "dan", "2026-12-10")],
    answers: [{ session_id: "a", glide: 4, grip: null, comment: null, created_at: "2026-12-10T19:00:00Z" }],
    requests: [
      { session_id: "b", token: "tok-b", created_at: "2026-12-10T18:00:00Z", expires_at: "2026-12-24T18:00:00Z", used_at: null },
      // An expired link does not count as open.
      { session_id: "c", token: "tok-c", created_at: "2026-11-10T18:00:00Z", expires_at: "2026-11-24T18:00:00Z", used_at: null },
    ],
    consent: (k) => k !== "dan",
  });
  assert.deepEqual(
    rows.map((r) => [r.sessionId, r.state, r.token]),
    [
      ["a", "answered", null],
      ["b", "open", "tok-b"],
      ["c", "ready", null],
      ["d", "no-consent", null],
    ],
  );
});
