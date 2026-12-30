import { test } from "node:test";
import assert from "node:assert/strict";
import { CHART_COLUMNS, DEFAULT_ORDER, FIRST_COLUMNS, chartRow, layerColumns, moveColumn, readColumns, readOrder, sortRows } from "./chart";

test("the first columns are the owner's list, in order", () => {
  assert.deepEqual(FIRST_COLUMNS, ["skier", "ski", "code", "waxed", "glide1", "glide2", "glide3", "grip1", "grip2", "grip3"]);
  assert.equal(new Set(CHART_COLUMNS.map((c) => c.key)).size, CHART_COLUMNS.length, "keys are unique");
});

test("layers go into columns in the order they went on, a fourth is counted not dropped", () => {
  const layers = [
    { zone: "glide" as const, position: 2, wax: "Swix TS8" },
    { zone: "glide" as const, position: 1, wax: "Swix PS8" },
    { zone: "grip" as const, position: 1, wax: "Rex Blue" },
  ];
  assert.deepEqual(layerColumns(layers, "glide"), ["Swix PS8", "Swix TS8", null]);
  assert.deepEqual(layerColumns(layers, "grip"), ["Rex Blue", null, null]);
  const many = [1, 2, 3, 4, 5].map((p) => ({ zone: "glide" as const, position: p, wax: `W${p}` }));
  assert.deepEqual(layerColumns(many, "glide"), ["W1", "W2", "W3 (+2 more)"]);
});

test("a pair never waxed has empty wax cells, and they sort last", () => {
  const ski = { id: "a", name: "Speedmax", technique: "Skate", gripType: null, maker: "Fischer", grind: null };
  const waxed = chartRow({
    ski: { ...ski, id: "b", name: "Carbonlite" },
    skier: "Finn P.",
    job: { waxedAt: "2026-12-04T15:38:00Z", venue: "Silver Star", layers: [], days: 3, glideRating: 3, gripRating: null, snowTempC: -1 },
  });
  const never = chartRow({ ski, skier: "Finn P.", job: null });
  assert.equal(never.cells.waxed, null);
  assert.equal(waxed.cells.snow?.text, "−1");
  assert.deepEqual(sortRows([never, waxed], "waxed", "desc").map((r) => r.id), ["b", "a"]);
  assert.deepEqual(sortRows([never, waxed], "waxed", "asc").map((r) => r.id), ["b", "a"]);
  assert.deepEqual(sortRows([waxed, never], "ski", "asc").map((r) => r.id), ["b", "a"]);
});

test("saved columns keep only known ones, in chart order", () => {
  assert.deepEqual(readColumns(["grip1", "nope", "ski"]), ["ski", "grip1"]);
  assert.deepEqual(readColumns("junk"), FIRST_COLUMNS);
  assert.deepEqual(readColumns([]), FIRST_COLUMNS);
});

test("a skin ski's first grip layer is Skin, waxed or not", () => {
  const ski = { id: "s", name: "Skins", technique: "Classic", gripType: "Skin", maker: null, grind: null, skin: true };
  const never = chartRow({ ski, skier: "Anna E.", job: null });
  assert.equal(never.cells.grip1?.text, "Skin");
  assert.equal(never.cells.grip2, null);
  const job = { waxedAt: "2026-12-04T15:38:00Z", venue: null, days: 1, glideRating: null, gripRating: null, snowTempC: null,
    layers: [{ zone: "grip" as const, position: 1, wax: "Swix Skin Boost" }] };
  const waxed = chartRow({ ski, skier: "Anna E.", job });
  assert.deepEqual([waxed.cells.grip1?.text, waxed.cells.grip2?.text], ["Skin", "Swix Skin Boost"]);
  assert.equal(chartRow({ ski: { ...ski, skin: false }, skier: "Anna E.", job: null }).cells.grip1, null);
});

test("a saved column order is made whole, Skier and Ski always first", () => {
  assert.deepEqual(readOrder(null), DEFAULT_ORDER);
  const order = readOrder(["snow", "ski", "nope", "waxed", "snow"]);
  assert.deepEqual(order.slice(0, 2), ["skier", "ski"]);
  assert.ok(order.indexOf("snow") < order.indexOf("waxed"), "the saved ones keep their order");
  assert.equal(order.length, DEFAULT_ORDER.length);
  assert.deepEqual([...order].sort(), [...DEFAULT_ORDER].sort());
});

test("moving a column puts it at the place asked, never before Skier and Ski", () => {
  const moved = moveColumn(DEFAULT_ORDER, "snow", 2);
  assert.deepEqual(moved.slice(0, 4), ["skier", "ski", "snow", "code"]);
  assert.deepEqual(moveColumn(DEFAULT_ORDER, "snow", 0).slice(0, 3), ["skier", "ski", "snow"]);
  assert.equal(moveColumn(DEFAULT_ORDER, "waxed", 99).at(-1), "waxed");
  assert.deepEqual(moveColumn(DEFAULT_ORDER, "skier", 5), DEFAULT_ORDER);
});

test("Last pace is offered under Columns, shown as min/km and sorted on seconds", () => {
  const ski = { id: "a", name: "Speedmax", technique: "Skate", gripType: null, maker: "Fischer", grind: null };
  const job = { waxedAt: "2026-12-04T15:38:00Z", venue: null, layers: [], days: 1, glideRating: null, gripRating: null, snowTempC: null };
  const row = chartRow({ ski, skier: "Finn P.", job: { ...job, pace: 275 } });
  assert.equal(row.cells.pace?.text, "4:35 /km");
  assert.equal(row.cells.pace?.sort, 275);
  assert.equal(chartRow({ ski, skier: "Finn P.", job }).cells.pace, null);
  assert.ok(!FIRST_COLUMNS.includes("pace"));
});
