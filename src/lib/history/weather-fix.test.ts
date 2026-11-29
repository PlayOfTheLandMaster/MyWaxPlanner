import { test } from "node:test";
import assert from "node:assert/strict";
import { readWeatherFix } from "./weather-fix";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

test("the air temperature and wind as they really were", () => {
  assert.deepEqual(readWeatherFix(form({ air_temp_c: "-7.5", wind_kmh: "20" })), { fix: { air_temp_c: -7.5, wind_kmh: 20 } });
  assert.deepEqual(readWeatherFix(form({ air_temp_c: "−4", wind_kmh: "" })), { fix: { air_temp_c: -4 } });
  assert.deepEqual(readWeatherFix(form({})), { fix: {} }, "empty boxes keep the forecast's");
});

test("a figure out of range is named, not saved", () => {
  assert.deepEqual(readWeatherFix(form({ air_temp_c: "45" })), { error: "Air temperature should be a number from -50 to 30." });
  assert.deepEqual(readWeatherFix(form({ wind_kmh: "-3" })), { error: "Wind should be a number from 0 to 200." });
});
