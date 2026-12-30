import { test } from "node:test";
import assert from "node:assert/strict";
import { gripWaxed } from "./grip";

test("the grip zone counts as waxed only on a classic ski with a grip wax", () => {
  const glide = { zone: "glide", layer_role: "temperature" };
  assert.equal(gripWaxed("classic", [glide, { zone: "grip", layer_role: "kick" }]), true);
  assert.equal(gripWaxed("classic", [glide, { zone: "grip", layer_role: null }]), true);
  assert.equal(gripWaxed("classic", [glide]), false);
  assert.equal(gripWaxed("classic", [glide, { zone: "grip", layer_role: "skin_care" }]), false);
  assert.equal(gripWaxed("skate", [glide, { zone: "grip", layer_role: "kick" }]), false);
});
