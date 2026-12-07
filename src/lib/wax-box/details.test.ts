import { test } from "node:test";
import assert from "node:assert/strict";
import { lacksAny, missing, parseIron, readDetails, type SheetRow } from "./details";

const row = (over: Partial<SheetRow> = {}): SheetRow => ({
  id: "x",
  brand: "B",
  name: "N",
  category: "hydrocarbon",
  group: "glide",
  form: null,
  range: null,
  iron_temp_c: 130,
  snow_types: ["fine_grained"],
  humidity_bands: ["dry"],
  fluoro_status: "fluoro_free",
  ...over,
});

test("a filled row lacks nothing", () => {
  assert.equal(lacksAny(row()), false);
});

test("iron is missing only for a wax that is ironed", () => {
  assert.equal(missing(row({ iron_temp_c: null })).iron, true);
  assert.equal(missing(row({ iron_temp_c: null, category: "hardwax" })).iron, false);
  assert.equal(missing(row({ iron_temp_c: null, category: "fluorocarbon", form: "liquid" })).iron, false);
});

test("Don't know counts as a missing fluoro mark", () => {
  assert.equal(missing(row({ fluoro_status: "unknown" })).fluoro, true);
});

test("a save is read and its lists put in the usual order", () => {
  const r = readDetails({ iron_temp_c: null, snow_types: ["icy", "falling"], humidity_bands: ["wet"], fluoro_status: "low" });
  assert.deepEqual(r, { details: { iron_temp_c: null, snow_types: ["falling", "icy"], humidity_bands: ["wet"], fluoro_status: "low" } });
});

test("a save out of range or with an unknown value is refused", () => {
  assert.ok("error" in readDetails({ iron_temp_c: 200, snow_types: [], humidity_bands: [], fluoro_status: "low" }));
  assert.ok("error" in readDetails({ iron_temp_c: 130.5, snow_types: [], humidity_bands: [], fluoro_status: "low" }));
  assert.ok("error" in readDetails({ iron_temp_c: null, snow_types: ["slush"], humidity_bands: [], fluoro_status: "low" }));
  assert.ok("error" in readDetails({ iron_temp_c: null, snow_types: [], humidity_bands: [], fluoro_status: "lots" }));
});

test("an iron box reads blank as none and refuses anything not a whole number", () => {
  assert.equal(parseIron(" "), null);
  assert.equal(parseIron("135"), 135);
  assert.equal(parseIron("13o"), "bad");
  assert.equal(parseIron("-5"), "bad");
});
