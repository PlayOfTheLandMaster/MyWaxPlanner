import { test } from "node:test";
import assert from "node:assert/strict";
import { weatherHeading } from "./label";

const now = new Date("2026-12-07T18:00:00Z");

test("a session already past has the weather at the time", () => {
  assert.equal(weatherHeading("2026-11-30T16:00:00Z", now), "Weather at time of session");
  assert.equal(weatherHeading("2026-12-07T18:00:00Z", now), "Weather at time of session");
});

test("a session still to come has a forecast", () => {
  assert.equal(weatherHeading("2026-12-08T09:00:00Z", now), "Forecast for the session");
  assert.equal(weatherHeading("not a date", now), "Forecast for the session");
});
