import { test } from "node:test";
import assert from "node:assert/strict";
import { pairMissing } from "./owner";

const skis = [
  { skier_id: "anna", technique: "skate" },
  { skier_id: null, technique: "classic" },
];

test("a wax job needs a pair when the skier has one of that technique", () => {
  assert.match(pairMissing(skis, "anna", "skate", null) ?? "", /Choose the skis first/);
  assert.equal(pairMissing(skis, "anna", "skate", "k1"), null, "a pair picked");
  assert.equal(pairMissing(skis, "anna", "classic", null), null, "no classic pair of hers: Not set is fine");
  assert.equal(pairMissing(skis, "finn", "skate", null), null, "another skier's pair does not count");
  assert.match(pairMissing(skis, null, "classic", null) ?? "", /classic pair to pick/);
});
