import { test } from "node:test";
import assert from "node:assert/strict";
import { AHEAD_DAYS, readAheadDay, skiDays } from "./ski-day";

test("skiDays: today, tomorrow, then named days as far as the forecast goes", () => {
  const days = skiDays("2026-12-19");
  assert.equal(days.length, AHEAD_DAYS + 1);
  assert.deepEqual(days[0], { date: "2026-12-19", label: "Today", short: "today" });
  assert.deepEqual(days[1], { date: "2026-12-20", label: "Tomorrow", short: "tomorrow" });
  assert.deepEqual(days[2], { date: "2026-12-21", label: "Mon 21 Dec", short: "Mon 21 Dec" });
  assert.equal(days[AHEAD_DAYS].date, "2026-12-25");
});

test("skiDays: crosses a month and a year", () => {
  const days = skiDays("2026-12-30");
  assert.equal(days[2].date, "2027-01-01");
  assert.equal(days[2].label, "Fri 1 Jan");
});

test("readAheadDay: only a later day within reach", () => {
  assert.equal(readAheadDay("2026-12-20", "2026-12-19"), "2026-12-20");
  assert.equal(readAheadDay("2026-12-25", "2026-12-19"), "2026-12-25");
  assert.equal(readAheadDay("2026-12-19", "2026-12-19"), null, "today is not a later day");
  assert.equal(readAheadDay("2026-12-18", "2026-12-19"), null);
  assert.equal(readAheadDay("2026-12-26", "2026-12-19"), null, "beyond the forecast");
  assert.equal(readAheadDay("tomorrow", "2026-12-19"), null);
  assert.equal(readAheadDay(undefined, "2026-12-19"), null);
});
