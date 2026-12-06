import { test } from "node:test";
import assert from "node:assert/strict";
import { undoable } from "./carry";

const base = { status: "planned", done_at: null, carry_day: null, awaiting_ski: false, waxed_at: null, occurred_at: "2026-12-06T18:00:00Z" };

test("a later day under way can be undone", () => {
  assert.equal(undoable({ ...base, carry_day: 3, waxed_at: "2026-12-06T18:00:00Z" }), true);
});

test("a wax job waxed for a future ski and started today can be undone", () => {
  assert.equal(undoable({ ...base, waxed_at: "2026-12-01T20:57:00Z" }), true);
});

test("not once done skiing, rated, still waiting, or waxed the same day", () => {
  assert.equal(undoable({ ...base, carry_day: 2, done_at: "2026-12-06T20:00:00Z" }), false);
  assert.equal(undoable({ ...base, carry_day: 2, status: "completed" }), false);
  assert.equal(undoable({ ...base, awaiting_ski: true, waxed_at: "2026-12-01T20:57:00Z" }), false);
  assert.equal(undoable({ ...base, waxed_at: "2026-12-06T16:00:00Z" }), false);
});
