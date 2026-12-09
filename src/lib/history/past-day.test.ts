import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, dayLabel, dayNumberOn, localToIso, pastDays, readPart, readPastDay } from "./past-day";

test("the days that may be recorded are the 14 before today, yesterday first", () => {
  const days = pastDays("2026-12-09");
  assert.equal(days.length, 14);
  assert.equal(days[0], "2026-12-08");
  assert.equal(days[13], "2026-11-25");
  assert.equal(addDays("2026-01-01", -1), "2025-12-31");
});

test("a past day is read only inside the window", () => {
  assert.equal(readPastDay("2026-12-07", "2026-12-09"), "2026-12-07");
  assert.equal(readPastDay("2026-12-09", "2026-12-09"), null);
  assert.equal(readPastDay("2026-12-10", "2026-12-09"), null);
  assert.equal(readPastDay("2026-11-24", "2026-12-09"), null);
  assert.equal(readPastDay("garbage", "2026-12-09"), null);
  assert.equal(readPastDay(null, "2026-12-09"), null);
});

test("morning unless afternoon", () => {
  assert.equal(readPart("pm"), "pm");
  assert.equal(readPart("x"), "am");
  assert.equal(readPart(null), "am");
});

test("a day's label", () => {
  assert.equal(dayLabel("2026-12-07"), "Mon 7 Dec");
});

test("a local time in a zone becomes the right moment", () => {
  assert.equal(localToIso("2026-12-07", "10:00", "America/Regina"), "2026-12-07T16:00:00.000Z");
  assert.equal(localToIso("2026-07-07", "14:00", "America/Vancouver"), "2026-07-07T21:00:00.000Z");
  assert.equal(localToIso("2026-12-07", "10:00", "UTC"), "2026-12-07T10:00:00.000Z");
});

test("a day's number counts the later days before it", () => {
  assert.equal(dayNumberOn([], "2026-12-07"), 2);
  assert.equal(dayNumberOn(["2026-12-05", "2026-12-08"], "2026-12-07"), 3);
});
