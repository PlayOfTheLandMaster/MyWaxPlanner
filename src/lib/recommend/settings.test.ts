import { test } from "node:test";
import assert from "node:assert/strict";
import { readSettings, settingsText } from "./settings";

test("settings default to off, off and on, and say nothing then", () => {
  const s = readSettings(null);
  assert.deepEqual(s, { hideDiscontinued: false, fluoroFreeOnly: false, otherBrands: true });
  assert.deepEqual(settingsText(s), []);
});

test("each setting away from its default is named under the plan", () => {
  const s = readSettings({ hide_discontinued: true, fluoro_free_only: true, other_brands: false });
  assert.deepEqual(settingsText(s), ["fluoro-free only", "discontinued waxes left out", "only brands you own"]);
});
