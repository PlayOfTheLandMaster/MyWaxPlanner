import assert from "node:assert/strict";
import { test } from "node:test";
import { GUIDE } from "./how-to";

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

// It once grew to over 5,000 words, a sentence with each change, until the
// owner said nobody would read it.
test("the how-to guide stays short", () => {
  const total = GUIDE.reduce((n, s) => n + words(s.title) + words(s.intro ?? "") + s.steps.reduce((m, t) => m + words(t), 0), 0);
  assert.ok(total <= 1100, `the guide is ${total} words; keep it to 1,100`);
  for (const s of GUIDE) {
    assert.ok(s.steps.length <= 6, `${s.id} has ${s.steps.length} steps; keep it to 6`);
    for (const step of s.steps) assert.ok(words(step) <= 35, `too long (${words(step)} words) in ${s.id}: ${step}`);
  }
});

test("each part of the guide has its own id", () => {
  assert.equal(new Set(GUIDE.map((s) => s.id)).size, GUIDE.length);
});
