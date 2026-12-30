import { test } from "node:test";
import assert from "node:assert/strict";
import { draftFields, draftKey, hasContent, hasWax, readDraft, withoutEmptyExtras, worthRestoring, type Draft } from "./draft";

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
