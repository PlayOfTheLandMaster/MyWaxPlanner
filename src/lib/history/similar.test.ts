import { test } from "node:test";
import assert from "node:assert/strict";
import { similarQuery } from "./similar";
import { activeCount, parseFilters, toQuery } from "./filters";

test("3 °C either side of today's snow, never above 0 °C, best glide first", () => {
  const q = new URLSearchParams(similarQuery({ snow_temp_c: -1.5, snow_humidity_band: "mid" }));
  assert.equal(q.get("tmin"), "-4.5");
  assert.equal(q.get("tmax"), "0");
  assert.equal(q.get("snowhum"), "mid");
  assert.equal(q.get("sort"), "glide");
  assert.equal(q.get("period"), "all");
});

test("very cold snow stops at −40 °C", () => {
  assert.equal(new URLSearchParams(similarQuery({ snow_temp_c: -39, snow_humidity_band: "dry" })).get("tmin"), "-40");
});

test("exactly 3 °C either side, not rounded outward", () => {
  const q = new URLSearchParams(similarQuery({ snow_temp_c: -5.6, snow_humidity_band: "mid" }));
  assert.deepEqual([q.get("tmin"), q.get("tmax")], ["-8.6", "-2.6"]);
});

test("the tick alone gives the range when the two boxes come empty, as on the owner's iPad", () => {
  const f = parseFilters({ period: "all", sort: "glide", near: "-5.6", tmin: "", tmax: "" });
  assert.deepEqual([f.tmin, f.tmax], [-8.6, -2.6]);
  assert.equal(activeCount(f), 2, "both ends, and not the tick as well");
  assert.match(toQuery(f), /near=-5\.6/);
  // A box filled in by hand wins.
  assert.equal(parseFilters({ near: "-5.6", tmin: "-12" }).tmin, -12);
  assert.equal(parseFilters({ tmin: "" }).tmin, undefined);
});
