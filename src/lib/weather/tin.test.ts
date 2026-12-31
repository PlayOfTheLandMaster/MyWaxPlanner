import { test } from "node:test";
import assert from "node:assert/strict";
import { tinFor, tinForRange, TINS, TIN_JOINS } from "./tin";

test("each temperature lands in its tin", () => {
  assert.equal(tinFor(-15).tin, "green");
  assert.equal(tinFor(-5).tin, "blue");
  assert.equal(tinFor(-0.2).tin, "violet");
  assert.equal(tinFor(1).tin, "yellow");
  assert.equal(tinFor(6).tin, "red");
});

test("a join belongs to the warmer tin", () => {
  assert.equal(tinFor(0).tin, "yellow");
  assert.equal(tinFor(-3).tin, "violet");
  assert.equal(tinFor(-10).tin, "blue");
  assert.equal(tinFor(3).tin, "red");
});

test("the marker sits at the joins and is held at the ends", () => {
  assert.equal(tinFor(-10).at, 20);
  assert.equal(tinFor(0).at, 60);
  assert.equal(tinFor(-1.5).at, 50);
  assert.equal(tinFor(-40).at, 0);
  assert.equal(tinFor(25).at, 100);
  assert.equal(tinFor(Number.NaN).at, 60);
});

test("one join between each pair of tins", () => {
  assert.equal(TIN_JOINS.length, TINS.length - 1);
});

test("a wax for most of the winter has no one tin", () => {
  const at = (lo: number, hi: number) => tinForRange({ published_temp_min_c: lo, published_temp_max_c: hi, temp_min_c: null, temp_max_c: null });
  for (const [lo, hi] of [[-22, 2], [-10, 10], [-30, 0], [-16, 0], [-8, 15]]) assert.equal(at(lo, hi), "all", `${lo} to ${hi}`);
  // Wide, but all cold or all warm; or an ordinary range across zero.
  assert.equal(at(-30, -10), "green");
  assert.equal(at(-25, -5), "green");
  assert.equal(at(0, 15), "red");
  assert.equal(at(-4, 4), "yellow");
});

test("a wax's tin is its printed range's middle, else its snow range's", () => {
  const none = { published_temp_min_c: null, published_temp_max_c: null, temp_min_c: null, temp_max_c: null };
  assert.equal(tinForRange({ ...none, published_temp_min_c: -12, published_temp_max_c: -4 }), "blue");
  assert.equal(tinForRange({ ...none, temp_min_c: -1, temp_max_c: 5 }), "yellow");
  assert.equal(tinForRange({ ...none, published_temp_min_c: -20, published_temp_max_c: -12, temp_min_c: 0, temp_max_c: 4 }), "green");
  assert.equal(tinForRange({ ...none, published_temp_min_c: -5 }), null);
  assert.equal(tinForRange(none), null);
});
