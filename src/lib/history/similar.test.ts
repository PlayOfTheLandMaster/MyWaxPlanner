import { test } from "node:test";
import assert from "node:assert/strict";
import { nearRange, similarValue } from "./similar";
import { activeCount, fieldsShown, parseFilters, similarOn, toQuery } from "./filters";

test("exactly 3 °C either side, never above 0 °C or below −40", () => {
  assert.deepEqual(nearRange(-5.6), { tmin: -8.6, tmax: -2.6 });
  assert.deepEqual(nearRange(-1.5), { tmin: -4.5, tmax: 0 });
  assert.equal(nearRange(-39).tmin, -40);
});

test("the tick sets the whole filter, whatever the form's own boxes sent with it", () => {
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

test("while on, the boxes stay empty and applying again keeps it", () => {
  const f = parseFilters({ similar: "-5.6,mid" });
  assert.equal(similarOn(f), true);
  assert.deepEqual(fieldsShown(f), { tmin: undefined, tmax: undefined, snowhum: [] });
  const on = { similar: "-5.6,mid", similar_was: "-5.6", tmin: "", tmax: "", period: "all", sort: "glide" };
  assert.deepEqual(parseFilters(on), f);
  assert.equal(parseFilters({ ...on, period: "season" }).period, "season");
  assert.equal(parseFilters({ similar: "-5.6", period: "30d" }).period, "30d", "picked in the same go");
  // A range typed since wins, and shows in the boxes.
  const typed = parseFilters({ ...on, tmin: "-12" });
  assert.deepEqual([typed.tmin, typed.tmax, similarOn(typed), fieldsShown(typed).tmin], [-12, undefined, false, -12]);
});

test("an untick leaves nothing behind, a link keeps it, and nonsense is no filter", () => {
  const off = { similar_was: "-5.6", tmin: "", tmax: "", period: "all", sort: "glide", technique: "skate" };
  assert.equal(toQuery(parseFilters(off)), "?technique=skate");
  assert.equal(parseFilters({ ...off, tmin: "-12" }).tmin, -12, "a range typed by hand stays");
  const link = parseFilters(Object.fromEntries(new URLSearchParams(toQuery(parseFilters({ similar: "-5.6" })))));
  assert.deepEqual([link.near, link.tmin, link.sort], [-5.6, -8.6, "glide"]);
  for (const similar of ["", "abc", "5", "-90"]) assert.equal(toQuery(parseFilters({ similar })), "");
});
