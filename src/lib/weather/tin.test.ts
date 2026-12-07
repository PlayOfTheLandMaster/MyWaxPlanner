import { test } from "node:test";
import assert from "node:assert/strict";
import { tinFor, TINS, TIN_JOINS } from "./tin";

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
