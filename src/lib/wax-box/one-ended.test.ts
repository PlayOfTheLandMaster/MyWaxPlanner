import { test } from "node:test";
import assert from "node:assert/strict";
import { rangeText } from "./describe";

const air = (min: number | null, max: number | null) =>
  rangeText({ published_temp_min_c: min, published_temp_max_c: max, temp_min_c: null, temp_max_c: null, brand: { temperature_basis: "air" } });

test("a range with one end says which way it runs", () => {
  assert.equal(air(null, -12), "−12 °C and colder, air");
  assert.equal(air(-7, null), "−7 °C and warmer, air");
  assert.equal(air(-8, -2), "−2 to −8 °C air");
});
