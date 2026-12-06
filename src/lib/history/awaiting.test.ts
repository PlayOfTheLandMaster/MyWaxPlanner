import { test } from "node:test";
import assert from "node:assert/strict";
import { stillOnSkis } from "./awaiting";
import { stageOf } from "./stage";

test("an unskied wax job drops off once its pair is waxed again", () => {
  const job = { id: "a", ski_id: "k", waxed_at: "2026-12-01T18:00:00.000Z" };
  assert.deepEqual(stillOnSkis([job], []).map((j) => j.id), ["a"]);
  assert.deepEqual(stillOnSkis([job], [{ id: "b", ski_id: "k", waxed_at: "2026-11-20T18:00:00.000Z" }]).map((j) => j.id), ["a"], "older waxing");
  assert.deepEqual(stillOnSkis([job], [{ id: "b", ski_id: "k", waxed_at: "2026-12-05T18:00:00.000Z" }]), [], "re-waxed later");
  assert.deepEqual(stillOnSkis([job], [{ id: "b", ski_id: "other", waxed_at: "2026-12-05T18:00:00.000Z" }]).map((j) => j.id), ["a"], "another pair");
  assert.deepEqual(stillOnSkis([{ ...job, ski_id: null }], [{ id: "b", ski_id: null, waxed_at: "2026-12-05T18:00:00.000Z" }]).length, 1, "no pair");
});

test("an unskied wax job stays at Ski, however old its date", () => {
  const s = { status: "planned" as const, occurred_at: "2026-12-01T18:00:00.000Z", waxed_at: "2026-12-01T18:00:00.000Z", done_at: null };
  const now = new Date("2026-12-06T18:00:00.000Z");
  assert.equal(stageOf({ ...s, awaiting_ski: true }, now), "ski");
  assert.equal(stageOf(s, now), "rate");
});
