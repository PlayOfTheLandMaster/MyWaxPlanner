import { test } from "node:test";
import assert from "node:assert/strict";
import { isIroned } from "./ironed";

test("solid glide waxes are ironed, liquids and kick waxes are not", () => {
  assert.equal(isIroned("hydrocarbon", null), true);
  assert.equal(isIroned("fluorocarbon", "block"), true);
  assert.equal(isIroned("fluorocarbon", "liquid"), false);
  assert.equal(isIroned("liquid_glider", "liquid"), false);
  assert.equal(isIroned("hardwax", null), false);
  assert.equal(isIroned("klister", "tube"), false);
});
