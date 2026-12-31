import assert from "node:assert/strict";
import { test } from "node:test";
import { GUIDE, type GuideSection } from "./how-to";
import { shopGuide } from "./shop-how-to";

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

// It once grew to over 5,000 words, a sentence with each change, until the
// owner said nobody would read it.
const check = (guide: GuideSection[], most: number) => {
  const total = guide.reduce((n, s) => n + words(s.title) + words(s.intro ?? "") + s.steps.reduce((m, t) => m + words(t), 0), 0);
  assert.ok(total <= most, `the guide is ${total} words; keep it to ${most}`);
  for (const s of guide) {
    assert.ok(s.steps.length <= 6, `${s.id} has ${s.steps.length} steps; keep it to 6`);
    for (const step of s.steps) assert.ok(words(step) <= 35, `too long (${words(step)} words) in ${s.id}: ${step}`);
  }
  assert.equal(new Set(guide.map((s) => s.id)).size, guide.length);
};

test("the how-to guide stays short", () => check(GUIDE, 1100));

test("the shop's guide is shorter still, and leaves labels out for a shop without them", () => {
  check(shopGuide(true), 400);
  const without = shopGuide(false);
  assert.ok(without.length < shopGuide(true).length);
  assert.doesNotMatch(JSON.stringify(without), /label/i);
});
