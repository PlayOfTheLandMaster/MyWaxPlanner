import { test } from "node:test";
import assert from "node:assert/strict";
import { lastChoice, type LastSession } from "./last";

const FAMILIES: [string, string][] = [
  ["any", "Let the app choose"],
  ["synthetic", "Fluoro-free performance"],
];
const skis = [
  { skier_id: null },
  { skier_id: "anna" },
];
const last = (over: Partial<LastSession> = {}): LastSession => ({ technique: "classic", mode: "race", family: "synthetic", ...over });

test("fills the mode and glide wax type of the last session, never the pair of skis", () => {
  const c = lastChoice(last(), "me", skis, FAMILIES);
  assert.deepEqual(c?.params, [["owner", "me"], ["mode", "race"], ["family", "synthetic"]]);
  assert.equal(c?.label, "Race · glide wax: fluoro-free performance");
});

test("a skier with no pairs has the technique filled, as there is no pair to pick", () => {
  const c = lastChoice(last(), "ben", skis, FAMILIES);
  assert.deepEqual(c?.params, [["owner", "ben"], ["technique", "classic"], ["mode", "race"], ["family", "synthetic"]]);
  assert.equal(c?.label, "Classic · Race · glide wax: fluoro-free performance");
});

test("a plan from before the glide wax type was kept fills the rest", () => {
  const c = lastChoice(last({ family: null }), "me", skis, FAMILIES);
  assert.deepEqual(c?.params, [["owner", "me"], ["mode", "race"]]);
  assert.equal(c?.label, "Race");
});

test("nothing for no last session, or for another skier with no saved skis", () => {
  assert.equal(lastChoice(null, "me", skis, FAMILIES), null);
  assert.equal(lastChoice(last(), "other", skis, FAMILIES), null);
});
