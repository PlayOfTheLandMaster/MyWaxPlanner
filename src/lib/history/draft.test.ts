import { test } from "node:test";
import assert from "node:assert/strict";
import { draftFields, draftKey, draftSummary, freeDraftName, hasContent, hasWax, readDraft, shopDrafts, unfinishedDrafts, withoutEmptyExtras, worthRestoring, type Draft } from "./draft";

test("only today's well-formed draft is restored", () => {
  const d = JSON.stringify({ v: 1, day: "2026-11-18", state: { technique: "classic" }, fields: { notes: "x" } });
  assert.equal(readDraft(d, "2026-11-18")?.state.technique, "classic");
  assert.equal(readDraft(d, "2026-11-19"), null);
  assert.equal(readDraft("not json", "2026-11-18"), null);
  assert.equal(readDraft(null, "2026-11-18"), null);
  assert.equal(readDraft(JSON.stringify({ v: 2, day: "2026-11-18", state: {}, fields: {} }), "2026-11-18"), null);
});

test("keeps the plain fields, leaving out hidden and state-held ones, and gathers repeats", () => {
  const entries: [string, string][] = [
    ["notes", "Cold and fast"],
    ["tz_offset", "420"],
    ["technique", "classic"],
    ["snow_types", "fresh"],
    ["snow_types", "fine"],
  ];
  assert.deepEqual(draftFields(entries, new Set(["tz_offset", "technique"])), { notes: "Cold and fast", snow_types: ["fresh", "fine"] });
});

test("an untouched form is not worth restoring", () => {
  assert.equal(hasContent({ notes: "", sky: "" }), false);
  assert.equal(hasContent({ notes: "", event_name: "Loppet" }), true);
  assert.equal(draftKey("record:me:new"), "mwp-draft:record:me:new");
});

test("only a wax job somebody started is worth restoring", () => {
  const d = (state: Record<string, unknown>, fields: Record<string, string> = {}): Draft => ({ v: 1, day: "2026-11-19", state, fields });
  assert.equal(worthRestoring(d({ technique: "classic", skiId: "x", layers: [{ user_product_id: "", custom_product: "" }], tags: [] })), false);
  assert.equal(worthRestoring(d({ layers: [{ user_product_id: "w1" }], tags: [] })), true);
  // Today's wax, filled in for a shop, is nobody's work until it is changed.
  assert.equal(worthRestoring(d({ layers: [{ user_product_id: "w1", day: true }], tags: [] })), false);
  const cold = { ...d({ layers: [], tags: [] }, { expected_temp_c: "-8" }), prefilled: { expected_temp_c: "-8" } };
  assert.equal(worthRestoring(cold), false);
  assert.equal(worthRestoring({ ...cold, fields: { expected_temp_c: "-12" } }), true);
  assert.equal(worthRestoring(d({ layers: [], tags: ["Nylon brush"] })), true);
  assert.equal(worthRestoring(d({ layers: [], tags: [] }, { finish_notes: "two passes" })), true);
});

test("an added layer nobody filled in is not brought back", () => {
  const wax = { zone: "glide", user_product_id: "w1", custom_product: "" };
  const empty = { zone: "glide", user_product_id: "", custom_product: "", iron_temp_c: "", passes: "", scrape_brush_steps: "" };
  assert.deepEqual(withoutEmptyExtras([wax, empty]), [wax]);
  assert.equal(withoutEmptyExtras([empty, empty]).length, 1, "the first is where a job starts");
  assert.equal(withoutEmptyExtras([wax, { ...empty, scrape_brush_steps: "brass" }]).length, 2, "typing is never dropped");
  assert.deepEqual([hasWax(wax), hasWax(empty), hasWax({ custom_product: "Old block" })], [true, false, true]);
});

test("a shop is offered each unfinished job for this customer, and a new one never writes over it", () => {
  const layers = [{ zone: "glide", user_product_id: "w1" }, { zone: "grip", user_product_id: "w2" }];
  const d = (at: string, state: object, fields = {}, day = "2026-12-30") => JSON.stringify({ v: 1, day, at, state, fields });
  const stored: [string, string | null][] = [
    [draftKey("shop:anna:"), d("2026-12-30T17:00:00Z", { layers, skiId: "s1", technique: "skate" }, { transaction_no: "T-9" })],
    [draftKey("shop:anna:T-10"), d("2026-12-30T20:00:00Z", { layers })],
    [draftKey("shop:anna:T-11"), d("2026-12-30T21:00:00Z", { layers: [] }, { transaction_no: "T-11" })],
    [draftKey("shop:anna:old"), d("2026-12-29T20:00:00Z", { layers }, {}, "2026-12-29")],
    [draftKey("shop:marc:"), d("2026-12-30T20:00:00Z", { layers })],
    [draftKey("record:anna:blank"), d("2026-12-30T20:00:00Z", { layers })],
    ["something else", "x"],
  ];
  const found = unfinishedDrafts(stored, shopDrafts("anna"), "2026-12-30");
  assert.deepEqual(found.map((f) => f.name), ["shop:anna:T-10", "shop:anna:"]);
  assert.equal(freeDraftName("shop:anna:", found.map((f) => f.name)), "shop:anna:#2");
  assert.equal(freeDraftName("shop:anna:", ["shop:anna:", "shop:anna:#2"]), "shop:anna:#3");
  assert.equal(freeDraftName("shop:anna:T-12", found.map((f) => f.name)), "shop:anna:T-12");
  const options = { skis: [{ id: "s1", name: "Race skate" }], waxes: [{ id: "w1", label: "Violet" }, { id: "w2", label: "Blue stick" }] };
  assert.deepEqual(draftSummary(found[1].draft, options), { ski: "Race skate", waxes: ["Violet"], transaction: "T-9", at: "2026-12-30T17:00:00Z" });
});
