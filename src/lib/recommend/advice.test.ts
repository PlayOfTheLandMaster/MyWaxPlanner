import { test } from "node:test";
import assert from "node:assert/strict";
import { conditionAdvice, type AdviceInput } from "./advice";

const c = (over: Partial<AdviceInput> = {}): AdviceInput => ({ technique: "classic", gripType: "waxable", air_temp_c: -2, track: null, sky: null, ...over });

test("a glazed track: harder glide wax, and klister for waxable classic", () => {
  const classic = conditionAdvice(c({ track: "glazed" }));
  assert.equal(classic.length, 2);
  assert.match(classic[0], /harder glide wax/);
  assert.match(classic[1], /klister/);
  // Skate, or a skin ski: the glide line only.
  assert.equal(conditionAdvice(c({ technique: "skate", gripType: null, track: "glazed" })).length, 1);
  assert.equal(conditionAdvice(c({ gripType: "skin", track: "glazed" })).length, 1);
});

test("sun on the snow near freezing: a warmer grip wax, waxable classic only", () => {
  assert.match(conditionAdvice(c({ sky: "sun", air_temp_c: 0 }))[0], /1 °C warmer/);
  assert.equal(conditionAdvice(c({ sky: "sun", air_temp_c: -5 })).length, 1);
  assert.equal(conditionAdvice(c({ sky: "sun", air_temp_c: 2 })).length, 1);
  assert.deepEqual(conditionAdvice(c({ sky: "sun", air_temp_c: -8 })), []);
  assert.deepEqual(conditionAdvice(c({ sky: "sun", air_temp_c: 3 })), []);
  assert.deepEqual(conditionAdvice(c({ sky: "sun", air_temp_c: null })), []);
  assert.deepEqual(conditionAdvice(c({ sky: "overcast", air_temp_c: 0 })), []);
  assert.deepEqual(conditionAdvice(c({ technique: "skate", gripType: null, sky: "sun", air_temp_c: 0 })), []);
});

test("soft, groomed or skied-in tracks and snowing skies change nothing", () => {
  for (const track of ["soft", "freshly_groomed", "skied_in"] as const) assert.deepEqual(conditionAdvice(c({ track })), []);
  assert.deepEqual(conditionAdvice(c({ sky: "snowing", air_temp_c: 0 })), []);
});
