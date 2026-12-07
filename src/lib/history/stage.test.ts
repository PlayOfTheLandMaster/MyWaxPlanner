import { test } from "node:test";
import assert from "node:assert/strict";
import { stageOf } from "./stage";

const at = "2026-11-21T16:00:00.000Z"; // the session's start
const now = (iso: string) => new Date(iso);

test("before the start it is time to wax", () => {
  assert.equal(stageOf({ status: "planned", occurred_at: at }, now("2026-11-21T07:00:00Z")), "wax");
});

test("from the start, for three hours, the skier is out skiing", () => {
  assert.equal(stageOf({ status: "planned", occurred_at: at }, now("2026-11-21T16:00:00Z")), "ski");
  assert.equal(stageOf({ status: "planned", occurred_at: at }, now("2026-11-21T18:59:00Z")), "ski");
});

test("after that it is time to rate", () => {
  assert.equal(stageOf({ status: "planned", occurred_at: at }, now("2026-11-21T19:00:00Z")), "rate");
  assert.equal(stageOf({ status: "planned", occurred_at: at }, now("2026-12-30T12:00:00Z")), "rate");
});

test("a rated session is done whenever it was", () => {
  assert.equal(stageOf({ status: "completed", occurred_at: at }, now("2026-11-21T07:00:00Z")), "done");
});

test("an unreadable time is treated as not started yet", () => {
  assert.equal(stageOf({ status: "planned", occurred_at: "soon" }, now("2026-11-21T07:00:00Z")), "wax");
});

test("once waxed, the next step is skiing, even before the start", () => {
  assert.equal(
    stageOf({ status: "planned", occurred_at: at, waxed_at: "2026-11-21T06:30:00Z" }, now("2026-11-21T07:00:00Z")),
    "ski",
  );
  // After skiing it is still time to rate, waxed or not.
  assert.equal(
    stageOf({ status: "planned", occurred_at: at, waxed_at: "2026-11-21T06:30:00Z" }, now("2026-11-21T20:00:00Z")),
    "rate",
  );
});

test("marked Done, the next step is rating, whatever the clock says", () => {
  assert.equal(stageOf({ status: "planned", occurred_at: at, done_at: "2026-11-21T08:00:00Z" }, now("2026-11-21T08:00:00Z")), "rate");
  assert.equal(stageOf({ status: "completed", occurred_at: at, done_at: "2026-11-21T08:00:00Z" }, now("2026-11-21T08:00:00Z")), "done");
});

test("waiting for a rating: skied or past the clock, never one not skied yet", async () => {
  const { waitingForRating } = await import("./stage");
  const later = now("2026-11-22T09:00:00Z");
  const rows = [
    { occurred_at: at, done_at: "2026-11-21T19:00:00Z" }, // Done Skiing
    { occurred_at: at }, // yesterday, past the clock
    { occurred_at: "2026-11-22T16:00:00Z", waxed_at: "2026-11-22T08:00:00Z" }, // today, still to ski
    { occurred_at: "2026-11-01T10:00:00Z", waxed_at: "2026-11-01T10:00:00Z", awaiting_ski: true }, // waxed for a future ski
  ];
  assert.equal(waitingForRating(rows, later), 2);
  assert.equal(waitingForRating([], later), 0);
});

test("rate the next one: the rated session's day first, earliest first, then older days", async () => {
  const { nextToRate } = await import("./stage");
  const later = now("2026-11-22T20:00:00Z");
  const dayOf = (iso: string) => iso.slice(0, 10);
  const rows = [
    { id: "old", occurred_at: "2026-11-20T10:00:00Z" },
    { id: "pm", occurred_at: "2026-11-22T13:00:00Z", done_at: "2026-11-22T15:00:00Z" },
    { id: "am", occurred_at: "2026-11-22T09:00:00Z" },
    { id: "future", occurred_at: "2026-11-01T10:00:00Z", waxed_at: "2026-11-01T10:00:00Z", awaiting_ski: true },
  ];
  assert.equal(nextToRate(rows, "2026-11-22", dayOf, later)?.id, "am");
  // Nothing left from that day: the oldest waiting.
  assert.equal(nextToRate(rows, "2026-11-21", dayOf, later)?.id, "old");
  assert.equal(nextToRate(rows, null, dayOf, later)?.id, "old");
  // Never one waxed for a future ski, and none when nothing waits.
  assert.equal(nextToRate([rows[3]], null, dayOf, later), null);
});
