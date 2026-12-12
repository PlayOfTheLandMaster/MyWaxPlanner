import { test } from "node:test";
import assert from "node:assert/strict";
import { formatPace, paceInput, readHours, readKm, readPace } from "./pace";

test("pace typed as min/km is kept as seconds per km", () => {
  assert.deepEqual(readPace("4:35", "min_km"), { value: 275 });
  assert.deepEqual(readPace(" 5 ", "min_km"), { value: 300 });
  assert.deepEqual(readPace("", "min_km"), { value: null });
});

test("pace typed as km/h is turned into seconds per km", () => {
  assert.deepEqual(readPace("12", "kmh"), { value: 300 });
  assert.deepEqual(readPace("13,2", "kmh"), { value: 272.7 });
});

test("a pace that cannot be read, or is out of range, is refused", () => {
  for (const [raw, unit] of [["4:75", "min_km"], ["fast", "min_km"], ["0:30", "min_km"], ["0", "kmh"], ["80", "kmh"], ["-5", "kmh"]] as const) {
    assert.ok(readPace(raw, unit).error, `${raw} ${unit}`);
  }
});

test("pace reads both ways, and goes back into either box", () => {
  assert.equal(formatPace(275), "4:35 /km · 13.1 km/h");
  assert.equal(formatPace(null), null);
  assert.equal(paceInput(275, "min_km"), "4:35");
  assert.equal(paceInput(300, "kmh"), "12");
});

test("moving time as Strava shows it, or as hours", () => {
  assert.deepEqual(readHours("1:25:30"), { value: 1.4 });
  assert.deepEqual(readHours("2:03"), { value: 2.1 });
  assert.deepEqual(readHours("1.5"), { value: 1.5 });
  assert.deepEqual(readHours(""), { value: null });
  assert.ok(readHours("1h25").error);
});

test("distance in km, with a comma or a point", () => {
  assert.deepEqual(readKm("21,44"), { value: 21.4 });
  assert.deepEqual(readKm(""), { value: null });
  assert.ok(readKm("21 km").error);
  assert.ok(readKm("3000").error);
});
