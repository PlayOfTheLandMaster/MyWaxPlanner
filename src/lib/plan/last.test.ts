import { test } from "node:test";
import assert from "node:assert/strict";
import { lastChoice, type LastSession } from "./last";

const FAMILIES: [string, string][] = [
  ["any", "Let the app choose"],
  ["synthetic", "Fluoro-free performance"],
];
const skis = [
  { id: "k1", name: "Speedmax", skier_id: null },
  { id: "k2", name: "Anna's skate", skier_id: "anna" },
];
const last = (over: Partial<LastSession> = {}): LastSession => ({ ski_id: "k1", technique: "classic", mode: "race", family: "synthetic", ...over });

test("fills the pair, mode and glide wax type of the last session", () => {
  const c = lastChoice(last(), "me", skis, FAMILIES);
  assert.deepEqual(c?.params, [["owner", "me"], ["ski", "k1"], ["mode", "race"], ["family", "synthetic"]]);
  assert.equal(c?.label, "Speedmax · Race · glide wax: fluoro-free performance");
});

test("a pair gone, or another skier's, leaves the technique to fill", () => {
  const gone = lastChoice(last({ ski_id: "deleted" }), "me", skis, FAMILIES);
  assert.deepEqual(gone?.params, [["owner", "me"], ["technique", "classic"], ["mode", "race"], ["family", "synthetic"]]);
  assert.equal(lastChoice(last({ ski_id: "k2" }), "me", skis, FAMILIES)?.params[1][0], "technique");
});

test("a plan from before the glide wax type was kept fills the rest", () => {
  const c = lastChoice(last({ family: null }), "me", skis, FAMILIES);
  assert.deepEqual(c?.params, [["owner", "me"], ["ski", "k1"], ["mode", "race"]]);
  assert.equal(c?.label, "Speedmax · Race");
});

test("nothing for no last session, or for another skier with no saved skis", () => {
  assert.equal(lastChoice(null, "me", skis, FAMILIES), null);
  assert.equal(lastChoice(last(), "other", skis, FAMILIES), null);
});
