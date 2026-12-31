import { test } from "node:test";
import assert from "node:assert/strict";
import { nearRange, similarValue } from "./similar";
import { activeCount, parseFilters, toQuery } from "./filters";

test("exactly 3 °C either side, never above 0 °C or below −40", () => {
  assert.deepEqual(nearRange(-5.6), { tmin: -8.6, tmax: -2.6 });
  assert.deepEqual(nearRange(-1.5), { tmin: -4.5, tmax: 0 });
  assert.equal(nearRange(-39).tmin, -40);
});

test("one press sets the whole filter, whatever the form's own boxes sent with it", () => {
  const f = parseFilters({ period: "season", tmin: "", tmax: "", sort: "date", technique: "skate", similar: similarValue(-5.6, "mid") });
  assert.deepEqual([f.tmin, f.tmax, f.period, f.sort, f.snowhum, f.near], [-8.6, -2.6, "all", "glide", ["mid"], -5.6]);
  assert.deepEqual(f.technique, ["skate"], "the other choices stay");
  // Old numbers in the boxes do not win.
  assert.equal(parseFilters({ tmin: "-20", tmax: "-15", similar: "-5.6" }).tmin, -8.6);
  // A shop's says nothing of humidity.
  const shop = parseFilters({ similar: similarValue(-5.6) });
  assert.deepEqual(shop.snowhum, []);
  assert.equal(activeCount(shop), 2, "both ends, and not the mark as well");
  assert.match(toQuery(shop), /near=-5\.6/);
});

test("a second press takes it off, and nonsense is no filter", () => {
  const f = parseFilters({ near: "-5.6", tmin: "-8.6", tmax: "-2.6", snowhum: "mid", period: "all", sort: "glide", technique: "skate", similar: "off" });
  assert.equal(toQuery(f), "?technique=skate");
  for (const similar of ["", "abc", "5", "-90"]) assert.equal(toQuery(parseFilters({ similar })), "");
});
