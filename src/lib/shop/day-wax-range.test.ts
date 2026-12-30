import assert from "node:assert/strict";
import { test } from "node:test";
import { outOfRange, type RangeRow } from "./day-wax-range";
import type { DayPlace } from "./day-wax";

const none = { temp_min_c: null, temp_max_c: null, old_temp_min_c: null, old_temp_max_c: null, published_temp_min_c: null, published_temp_max_c: null, old_published_temp_min_c: null, old_published_temp_max_c: null };
const violet: RangeRow = { ...none, published_temp_min_c: -8, published_temp_max_c: -2, brand: { temperature_basis: "air" } };
const at = (air: number | null, snow_type = "fresh_set"): DayPlace =>
  ({ venue: "Canmore", venue_id: "v", when: "today", air, read_at: null, corrected: false, snow: air === null ? null : { day: "2026-12-30", venue_id: "v", snow_temp_c: -9, snow_humidity_band: "dry", snow_type, track: null, measured: false, checked_at: "" } }) as DayPlace;

test("a wax outside its printed range is named, and one inside is not", () => {
  assert.equal(outOfRange("temperature", violet, at(-5)), null);
  assert.equal(outOfRange("temperature", violet, at(-8)), null);
  assert.match(outOfRange("temperature", violet, at(-12))!, /^is made for −2 to −8 °C, and the air is −12 °C$/);
  assert.ok(outOfRange("kick", violet, at(1)));
});

test("nothing is said with no range, no forecast, or a base wax", () => {
  assert.equal(outOfRange("temperature", { ...none, brand: { temperature_basis: "air" } }, at(-12)), null);
  assert.equal(outOfRange("temperature", violet, at(null)), null);
  assert.equal(outOfRange("base", violet, at(-12)), null);
});

test("a second range for old snow is the one used on old snow", () => {
  const two = { ...violet, old_published_temp_min_c: -15, old_published_temp_max_c: -5 };
  assert.ok(outOfRange("kick", two, at(-12)));
  assert.equal(outOfRange("kick", two, at(-12, "transformed")), null);
});
