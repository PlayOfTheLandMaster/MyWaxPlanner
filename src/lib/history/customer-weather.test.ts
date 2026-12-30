import assert from "node:assert/strict";
import { test } from "node:test";
import { withCustomerDay } from "./customer-weather";

const job = { air_temp_c: null, snow_temp_c: null, venue_name: null, occurred_at: "2026-12-29T20:00:00Z" };
const day = { skied_on: "2026-12-31", place: "Canmore Nordic Centre, AB", air_temp_c: -5.5, snow_temp_c: -7 };

test("a shop's job takes the day, place and weather of its customer's rating", () => {
  assert.deepEqual(withCustomerDay(job, day), { air_temp_c: -5.5, snow_temp_c: -7, venue_name: "Canmore Nordic Centre", occurred_at: "2026-12-31T12:00:00Z" });
});

test("a job with weather of its own keeps all of it, and so does one never rated", () => {
  const own = { ...job, air_temp_c: 0, venue_name: "Mount Shark" };
  assert.equal(withCustomerDay(own, day), own);
  assert.equal(withCustomerDay(job, undefined), job);
});

test("a rating with no weather changes nothing", () => {
  assert.equal(withCustomerDay(job, { ...day, air_temp_c: null, snow_temp_c: null }), job);
});
