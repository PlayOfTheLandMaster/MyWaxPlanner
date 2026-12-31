import assert from "node:assert/strict";
import { test } from "node:test";
import { takesGrip } from "./grip";

test("classic skis have grip to rate, skate skis do not", () => {
  assert.equal(takesGrip("classic"), true);
  assert.equal(takesGrip("skate"), false);
});
