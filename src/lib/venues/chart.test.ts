import test from "node:test";
import assert from "node:assert/strict";
import { sortRows } from "@/lib/chart/columns";
import { filterCount, matches, NO_FILTERS, venueRow, type ChartVenue } from "./chart";

const v = (over: Partial<ChartVenue>): ChartVenue => ({
  id: "1", user_id: null, name: "Canmore Nordic Centre", region: "Canmore, AB", latitude: 51.0887, longitude: -115.3893, elevation_m: 1400, hidden: false, home: false, sessions: 0, ...over,
});

test("a hidden venue shows only when Hidden is ticked", () => {
  const hidden = v({ hidden: true });
  assert.equal(matches(hidden, NO_FILTERS), false);
  assert.equal(matches(hidden, { text: "", owners: ["hidden"] }), true);
  assert.equal(matches(v({}), { text: "", owners: ["hidden"] }), false);
});

test("the text looks at the name and the area, and ticks mean any of them", () => {
  assert.equal(matches(v({ name: "Lake Louise", region: "Banff National Park, AB" }), { text: "banff", owners: [] }), true);
  assert.equal(matches(v({}), { text: "ontario", owners: [] }), false);
  assert.equal(matches(v({ user_id: "me" }), { text: "", owners: ["yours", "shared"] }), true);
  assert.equal(matches(v({ user_id: "me" }), { text: "", owners: ["shared"] }), false);
  assert.equal(filterCount({ text: " ", owners: [] }), 0);
  assert.equal(filterCount({ text: "a", owners: ["yours"] }), 2);
});

test("cells: height in metres, home first, and no position says what it costs", () => {
  const c = venueRow(v({ elevation_m: null, latitude: null, longitude: null })).cells;
  assert.equal(c.height, null);
  assert.equal(c.position?.text, "None, so no forecast");
  assert.equal(venueRow(v({})).cells.height?.text, "1400 m");
  const rows = [venueRow(v({ id: "a" })), venueRow(v({ id: "b", home: true }))];
  assert.equal(sortRows(rows, "home", "asc")[0].id, "b");
});
