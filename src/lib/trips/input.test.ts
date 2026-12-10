import { test } from "node:test";
import assert from "node:assert/strict";
import { isPast, readTrip, tripDates } from "./input";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

test("a trip needs a name and a real first day", () => {
  assert.ok("error" in readTrip(form({ name: "", starts_on: "2027-01-12" })));
  assert.ok("error" in readTrip(form({ name: "Nationals", starts_on: "2027-02-30" })));
  assert.ok("error" in readTrip(form({ name: "Nationals", starts_on: "2027-01-12", ends_on: "2027-01-10" })));
});

test("a one-day trip keeps no last day, and unknown ids are dropped", () => {
  const r = readTrip(form({ name: "Nationals", kind: "race", starts_on: "2027-01-12", ends_on: "2027-01-12", venue_id: "x" }));
  assert.ok(!("error" in r));
  assert.equal(r.kind, "race");
  assert.equal(r.ends_on, null);
  assert.equal(r.venue_id, null);
});

test("dates read short", () => {
  assert.equal(tripDates("2027-01-12", null), "Jan 12, 2027");
  assert.equal(tripDates("2027-01-12", "2027-01-14"), "Jan 12–14, 2027");
  assert.equal(tripDates("2027-01-30", "2027-02-02"), "Jan 30 – Feb 2, 2027");
  assert.equal(tripDates("2026-12-30", "2027-01-02"), "Dec 30, 2026 – Jan 2, 2027");
});

test("a trip is past once its last day is before today", () => {
  assert.equal(isPast({ starts_on: "2027-01-12", ends_on: "2027-01-14" }, "2027-01-14"), false);
  assert.equal(isPast({ starts_on: "2027-01-12", ends_on: "2027-01-14" }, "2027-01-15"), true);
  assert.equal(isPast({ starts_on: "2027-01-12", ends_on: null }, "2027-01-13"), true);
});
