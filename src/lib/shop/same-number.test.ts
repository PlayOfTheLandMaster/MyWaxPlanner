import assert from "node:assert/strict";
import { test } from "node:test";
import { allowed, clashing, clashWords, type NumberedJob } from "./same-number";

const job = (id: string, skier_id: string | null, at = "2026-12-28T18:00:00Z"): NumberedJob => ({ id, skier_id, name: skier_id && `Customer ${skier_id}`, at });

test("a second pair for the same customer may share the number", () => {
  assert.equal(clashing([job("1", "a")], { jobId: null, skierId: "a" }), null);
});

test("another customer's number is asked about, naming the latest job", () => {
  const jobs = [job("1", "a", "2026-12-01T18:00:00Z"), job("2", "b")];
  assert.equal(clashing(jobs, { jobId: null, skierId: "c" })?.id, "2");
  assert.equal(clashing([], { jobId: null, skierId: "c" }), null);
});

test("an edit that leaves its number alone is never asked again", () => {
  assert.equal(clashing([job("1", "a"), job("2", "b")], { jobId: "2", skierId: "b" }), null);
});

test("the words name who has it and the day where the shop is", () => {
  const w = clashWords("1042", { id: "1", skier_id: "a", name: "Marc D.", at: "2026-12-29T02:00:00Z" }, "America/Edmonton");
  assert.match(w, /Transaction 1042 is already on a wax job for Marc D\., 28 December\./);
});

test("Use it anyway counts only for the number it was tapped for", () => {
  assert.equal(allowed("TX-1", "tx-1"), true);
  assert.equal(allowed("TX-2", "TX-1"), false);
  assert.equal(allowed("TX-1", null), false);
});
