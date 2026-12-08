import { test } from "node:test";
import assert from "node:assert/strict";
import { allHumidity, allSnow, narrows } from "./all-snow";
import { HUMIDITY_BANDS, SNOW_TYPES } from "./vocab";

test("all eight snow types is all snow, in any order", () => {
  assert.equal(allSnow([...SNOW_TYPES].reverse()), true);
  assert.equal(allSnow(SNOW_TYPES.slice(1)), false);
  assert.equal(allSnow([]), false);
});

test("only a partial list narrows the suggestions", () => {
  assert.equal(narrows([], SNOW_TYPES), false);
  assert.equal(narrows([...SNOW_TYPES], SNOW_TYPES), false);
  assert.equal(narrows(["wet"], SNOW_TYPES), true);
  assert.equal(allHumidity([...HUMIDITY_BANDS]), true);
  assert.equal(narrows(["dry"], HUMIDITY_BANDS), true);
});
