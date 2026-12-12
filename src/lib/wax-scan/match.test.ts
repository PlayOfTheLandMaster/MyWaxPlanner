import { test } from "node:test";
import assert from "node:assert/strict";
import { scanRows } from "./rows";
import { brandOf, matchOne, nameScore, rangeAgreement, type MatchProduct, type ReadWax } from "./match";

const p = (id: string, brand: string, name: string, lo: number | null = null, hi: number | null = null): MatchProduct => ({
  id,
  name,
  category: "hardwax",
  form: null,
  brand: { name: brand },
  published_temp_min_c: lo,
  published_temp_max_c: hi,
  temp_min_c: null,
  temp_max_c: null,
});

const read = (brand: string | null, name: string, low: number | null = null, high: number | null = null, legible: ReadWax["legible"] = "clear"): ReadWax => ({
  brand,
  name,
  low_c: low,
  high_c: high,
  where: "top row",
  legible,
});

const list = [
  p("v40", "Swix", "V40 Blue Extra", -10, -1),
  p("v45", "Swix", "V45 Violet Special", -3, 0),
  p("v30", "Swix", "V30 Blue", -15, -2),
  p("rexblue", "Rex", "Blue", -10, -3),
];

test("names compare by words, and by one held whole in the other", () => {
  assert.equal(nameScore("V40 Blue Extra", "V40 Blue Extra"), 1);
  assert.ok(nameScore("V 40", "V40 Blue Extra") >= 0.85);
  assert.ok(nameScore("Blue", "V45 Violet Special") < 0.35);
});

test("the brand is the one the label names, else the start of the name", () => {
  assert.equal(brandOf(read("SWIX", "V40"), ["Swix", "Rex"]), "Swix");
  assert.equal(brandOf(read(null, "Rex Blue"), ["Swix", "Rex"]), "Rex");
  assert.equal(brandOf(read("Unknown Co", "Blue"), ["Swix", "Rex"]), null);
});

test("a printed range agrees, disagrees, or says nothing", () => {
  assert.equal(rangeAgreement(read("Swix", "V40", -1, -10), list[0]), 1);
  assert.equal(rangeAgreement(read("Swix", "V40", -3, 0), list[0]), 0);
  assert.equal(rangeAgreement(read("Swix", "V40"), list[0]), 0);
});

test("generic words and model-number endings do not stand in the way", () => {
  assert.equal(nameScore("V30 Blue", "V30 Blue Hardwax"), 1);
  assert.equal(nameScore("Synthetic Grip Wax Green", "Synthetic Green"), 1);
  assert.ok(nameScore("KX45 Violet Special Klister", "KX45N Violet Special Klister") >= 0.85);
  assert.ok(nameScore("Blue", "Blue Klister") < 0.8);
});

test("a clear label of a wax on the list is matched with confidence", () => {
  const m = matchOne(read("Swix", "Swix V40 Blue Extra", -10, -1), list);
  assert.equal(m.candidates[0].product.id, "v40");
  assert.equal(m.confident, true);
});

test("the brand keeps another maker's wax of the same name out", () => {
  const m = matchOne(read("Rex", "Blue", -10, -3), list);
  assert.deepEqual(
    m.candidates.map((c) => c.product.id),
    ["rexblue"],
  );
});

test("a half-read label is offered but never preselected", () => {
  const m = matchOne(read("Swix", "V40 Blue Extra", null, null, "partly"), list);
  assert.equal(m.candidates[0].product.id, "v40");
  assert.equal(m.confident, false);
});

test("two close names are offered both, not guessed between", () => {
  const m = matchOne(read("Swix", "Blue"), list);
  assert.ok(m.candidates.length >= 2);
  assert.equal(m.confident, false);
});

test("a wax not on the list has no candidates", () => {
  const m = matchOne(read("Swix", "Marathon Pure"), list);
  assert.equal(m.candidates.length, 0);
  assert.equal(m.confident, false);
});

test("rows preselect only a sure match, and ask an iron temperature only when none is known", () => {
  const glide = { ...p("lf8", "Swix", "LF8 Red", -4, 4), category: "hydrocarbon", iron_temp_c: null, brand: { name: "Swix", temperature_basis: "air" as const } };
  const known = { ...p("ch6", "Swix", "CH6 Blue", -12, -6), category: "hydrocarbon", iron_temp_c: 140, brand: { name: "Swix", temperature_basis: "air" as const } };
  const sure = matchOne(read("Swix", "LF8 Red", -4, 4), [glide, known]);
  const unsure = matchOne(read("Swix", "CH6 Blue", null, null, "partly"), [glide, known]);
  const rows = scanRows([sure, unsure], "glide", new Set(["ch6"]), new Map([["x", 130]]));
  assert.equal(rows[0].preselect, "lf8");
  assert.equal(rows[0].options[0].askIron, true);
  assert.equal(rows[0].readRange, "+4 to −4 °C");
  assert.equal(rows[1].preselect, null);
  assert.equal(rows[1].options[0].askIron, false);
  assert.equal(rows[1].options[0].inBox, true);
  const own = scanRows([sure], "glide", new Set(), new Map([["lf8", 135]]));
  assert.equal(own[0].options[0].askIron, false);
});
