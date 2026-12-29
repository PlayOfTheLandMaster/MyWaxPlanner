import test from "node:test";
import assert from "node:assert/strict";
import { countsText, countWaxes, dueCount, isDue, readCheck, readSource, sourcesCsv, type CatalogueWax, type Source } from "./sources";

const wax = (over: Partial<CatalogueWax> = {}): CatalogueWax => ({
  brand_id: "b", category: "hydrocarbon", category_group: "glide", form: "block", published_temp_min_c: -5, published_temp_max_c: 0,
  temp_min_c: null, temp_max_c: null, iron_temp_c: 130, snow_types: ["wet"], ...over,
});
const source = (over: Partial<Source> = {}): Source => ({
  id: "1", kind: "wax", name: "Swix", brand_id: "b", urls: ["https://example.com"], gives: "", rules: "", notes: "", checks: [], ...over,
});
const form = (o: Record<string, string>) => {
  const f = new FormData();
  Object.entries(o).forEach(([k, v]) => f.set(k, v));
  return f;
};

test("counts only the figures a wax of its kind should have", () => {
  const c = countWaxes([
    wax(),
    wax({ published_temp_min_c: null, published_temp_max_c: null, snow_types: [], iron_temp_c: null }),
    wax({ published_temp_min_c: null, published_temp_max_c: -7 }), // "-7 and colder" is a range
    wax({ category: "liquid_glider", form: "liquid", iron_temp_c: null }),
    wax({ category: "base_cleaner", category_group: "solvents", published_temp_min_c: null, published_temp_max_c: null, iron_temp_c: null, snow_types: [] }),
  ]).get("b")!;
  assert.deepEqual(c, { waxes: 5, noRange: 1, noSnow: 1, noIron: 1 });
  assert.equal(countsText(c), "5 waxes, 1 with no temperature range, 1 with no snow type, 1 with no iron temperature");
  assert.equal(countsText({ waxes: 1, noRange: 0, noSnow: 0, noIron: 0 }), "1 wax");
});

test("a source is due from each 1 October until it is checked", () => {
  assert.equal(isDue(undefined, "2026-12-29"), true);
  assert.equal(isDue("2026-12-11", "2026-12-29"), false);
  assert.equal(isDue("2026-12-11", "2027-09-30"), false);
  assert.equal(isDue("2026-12-11", "2027-10-01"), true);
  assert.equal(isDue("2027-10-01", "2027-10-01"), false);
  assert.equal(isDue("2026-09-30", "2027-01-05"), true);
  assert.equal(dueCount([source(), source({ checks: [{ id: "c", checked_on: "2026-12-11", changes: "" }] })], "2026-12-29"), 1);
});

test("an edit takes https links only, one a line", () => {
  assert.deepEqual(readSource(form({ urls: " https://a.example/x \r\n\r\nhttps://b.example", gives: "Names", rules: "", notes: "" })), {
    edit: { urls: ["https://a.example/x", "https://b.example"], gives: "Names", rules: "", notes: "" },
  });
  for (const urls of ["javascript:alert(1)", "http://a.example", "https://a b"]) assert.ok("error" in readSource(form({ urls })));
});

test("a check needs a real date, not after today", () => {
  assert.deepEqual(readCheck(form({ checked_on: "2026-12-29", changes: " Two new " }), "2026-12-29"), { checked_on: "2026-12-29", changes: "Two new" });
  for (const checked_on of ["", "2026-13-01", "2026-12-30", "1999-01-01"]) assert.ok("error" in readCheck(form({ checked_on }), "2026-12-29"));
});

test("the spreadsheet has a row a source, with its checks", () => {
  const csv = sourcesCsv([source({ notes: "=1+1", checks: [{ id: "c", checked_on: "2026-12-11", changes: "New" }] })], countWaxes([wax()]), "2026-12-29");
  const lines = csv.trimEnd().split("\r\n");
  assert.equal(lines.length, 2);
  assert.match(lines[1], /^Waxes,Swix,https:\/\/example\.com,,,'=1\+1,2026-12-11,,1,0,0,0,2026-12-11: New$/);
});
