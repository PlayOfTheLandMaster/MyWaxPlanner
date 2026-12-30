import test from "node:test";
import assert from "node:assert/strict";
import { sortRows } from "@/lib/chart/columns";
import { filterCount, matches, NO_FILTERS, placeChoices, venueRow, type ChartVenue } from "./chart";

const v = (over: Partial<ChartVenue>): ChartVenue => ({
  id: "1", user_id: null, name: "Canmore Nordic Centre", region: "Canmore, AB", latitude: 51.0887, longitude: -115.3893, elevation_m: 1400, hidden: false, home: false, sessions: 0, ...over,
});

test("a hidden venue shows only when Hidden is ticked", () => {
  const hidden = v({ hidden: true });
  assert.equal(matches(hidden, NO_FILTERS), false);
  assert.equal(matches(hidden, { ...NO_FILTERS, owners: ["hidden"] }), true);
  assert.equal(matches(v({}), { ...NO_FILTERS, owners: ["hidden"] }), false);
});

test("the text looks at the name and the area, and ticks mean any of them", () => {
  assert.equal(matches(v({ name: "Lake Louise", region: "Banff National Park, AB" }), { ...NO_FILTERS, text: "banff" }), true);
  assert.equal(matches(v({}), { ...NO_FILTERS, text: "ontario" }), false);
  assert.equal(matches(v({ user_id: "me" }), { ...NO_FILTERS, owners: ["yours", "shared"] }), true);
  assert.equal(matches(v({ user_id: "me" }), { ...NO_FILTERS, owners: ["shared"] }), false);
  assert.equal(filterCount({ ...NO_FILTERS, text: " ", owners: [] }), 0);
  assert.equal(filterCount({ ...NO_FILTERS, text: "a", owners: ["yours"] }), 2);
});

test("cells: height in metres, home first, and no position says what it costs", () => {
  const c = venueRow(v({ elevation_m: null, latitude: null, longitude: null })).cells;
  assert.equal(c.height, null);
  assert.equal(c.position?.text, "None, so no forecast");
  assert.equal(venueRow(v({})).cells.height?.text, "1400 m");
  const rows = [venueRow(v({ id: "a" })), venueRow(v({ id: "b", home: true }))];
  assert.equal(sortRows(rows, "home", "asc")[0].id, "b");
});

test("filters by country and by province or state, however each is written", () => {
  const quebec = v({ region: "Gatineau, Québec, Canada" });
  const alberta = v({ region: "Canmore, AB" });
  const vermont = v({ region: "Craftsbury, Vermont, United States" });
  assert.equal(matches(quebec, { ...NO_FILTERS, country: "Canada", province: "Quebec" }), true);
  assert.equal(matches(alberta, { ...NO_FILTERS, province: "Quebec" }), false);
  assert.equal(matches(vermont, { ...NO_FILTERS, country: "Canada" }), false);
  const all = [quebec, alberta, vermont, v({ region: null })];
  assert.deepEqual(placeChoices(all, "").countries, ["Canada", "United States", "Other places"]);
  assert.deepEqual(placeChoices(all, "Canada").provinces, ["Alberta", "Quebec"]);
  assert.equal(filterCount({ ...NO_FILTERS, country: "Canada", province: "Alberta" }), 2);
});

test("country and region have columns of their own, empty when the area does not say", () => {
  const cells = (region: string | null) => [venueRow(v({ region })).cells.country?.text, venueRow(v({ region })).cells.province?.text];
  assert.deepEqual(cells("Canmore, AB"), ["Canada", "Alberta"]);
  assert.deepEqual(cells("Mora, Dalarna County, Sweden"), ["Sweden", "Dalarna County"]);
  assert.deepEqual(cells(null), [undefined, undefined]);
});
