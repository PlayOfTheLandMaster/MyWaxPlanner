import { test } from "node:test";
import assert from "node:assert/strict";
import { latestAnswers } from "./answers";

test("each job keeps its newest answer", () => {
  const m = latestAnswers([
    { session_id: "a", glide: 2, grip: null, comment: "old", created_at: "2026-12-01T10:00:00Z" },
    { session_id: "a", glide: 4, grip: 3, comment: null, created_at: "2026-12-02T10:00:00Z" },
    { session_id: "b", glide: 5, grip: null, comment: "fast", created_at: "2026-12-01T10:00:00Z" },
  ]);
  assert.deepEqual(m.get("a"), { glide: 4, grip: 3, comment: null });
  assert.deepEqual(m.get("b"), { glide: 5, grip: null, comment: "fast" });
  assert.equal(m.get("c"), undefined);
});
