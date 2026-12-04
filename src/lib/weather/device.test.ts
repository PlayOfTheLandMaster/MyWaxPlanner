import { test } from "node:test";
import assert from "node:assert/strict";
import { forecastUrl, hoursOf, isOpenMeteo, placeKey } from "./forecast";

const reply = (n = 2) => ({
  elevation: 1600,
  utc_offset_seconds: -28800,
  timezone: "America/Vancouver",
  latitude: 50.36,
  longitude: -119.06,
  hourly: {
    time: Array.from({ length: n }, (_, i) => `2026-12-05T0${i}:00`),
    temperature_2m: Array(n).fill(-5),
    relative_humidity_2m: Array(n).fill(80),
    snowfall: Array(n).fill(0),
    rain: Array(n).fill(0),
    cloud_cover: Array(n).fill(50),
    wind_speed_10m: Array(n).fill(10),
    weather_code: Array(n).fill(3),
    is_day: Array(n).fill(0),
  },
});

test("a device's reply is kept only when it has every hourly series, all the same length", () => {
  assert.equal(isOpenMeteo(reply()), true);
  const short = reply();
  short.hourly.wind_speed_10m = [10];
  assert.equal(isOpenMeteo(short), false);
  assert.equal(isOpenMeteo({ hourly: {} }), false);
  assert.equal(isOpenMeteo("<html>"), false);
  assert.equal(hoursOf(reply(3) as never).length, 3);
});

test("the device asks the same place the server would, reaching back as far as needed", () => {
  const v = { latitude: 50.36, longitude: -119.06, elevation_m: 1600 };
  const u = new URL(forecastUrl(v, 14));
  assert.equal(u.origin + u.pathname, "https://api.open-meteo.com/v1/forecast");
  assert.equal(u.searchParams.get("past_days"), "14");
  assert.equal(u.searchParams.get("elevation"), "1600");
  assert.equal(placeKey(v), "50.36,-119.06,1600");
  assert.equal(placeKey({ ...v, elevation_m: null }), "50.36,-119.06,");
});
