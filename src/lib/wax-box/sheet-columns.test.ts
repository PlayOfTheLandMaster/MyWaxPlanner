import { test } from "node:test";
import assert from "node:assert/strict";
import { SHEET_COLUMNS, sheetOrder } from "./sheet-columns";
import type { SheetRow } from "./details";

const row = (id: string, o: Partial<SheetRow>): SheetRow => ({
  id, brand: "B", name: id, category: "hydrocarbon", group: "glide", form: null, range: null, iron_temp_c: null, snow_types: [], humidity_bands: [], fluoro_status: "unknown", ...o,
});

test("brand and wax stay first; the rest move", () => {
  assert.deepEqual(SHEET_COLUMNS.moveColumn(SHEET_COLUMNS.defaultOrder, "fluoro", 0).slice(0, 4), ["brand", "wax", "fluoro", "type"]);
});

test("a range sorts by its warmer end, and a wax with none comes last either way", () => {
  const rows = [row("none", {}), row("cold", { range: "−6 to −12 °C" }), row("warm", { range: "+10 to 0 °C" })];
  assert.deepEqual(sheetOrder(rows, "range", "asc"), ["cold", "warm", "none"]);
  assert.deepEqual(sheetOrder(rows, "range", "desc"), ["warm", "cold", "none"]);
});

test("iron sorts as a number, blanks last", () => {
  assert.deepEqual(sheetOrder([row("a", { iron_temp_c: 130 }), row("b", {}), row("c", { iron_temp_c: 95 })], "iron", "asc"), ["c", "a", "b"]);
});
