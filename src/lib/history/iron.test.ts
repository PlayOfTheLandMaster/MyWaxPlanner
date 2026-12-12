import { test } from "node:test";
import assert from "node:assert/strict";
import { ironForWax, methodForWax } from "./iron";

const wax = (iron: number | null) => ({ iron_temp_c: iron });

test("choosing a wax fills in its iron temperature", () => {
  assert.equal(ironForWax("", undefined, wax(145)), "145");
  assert.equal(ironForWax("", undefined, wax(null)), "");
});

test("changing the wax replaces the old wax's figure, or clears it", () => {
  assert.equal(ironForWax("145", wax(145), wax(130)), "130");
  assert.equal(ironForWax("145", wax(145), wax(null)), "");
});

test("a number typed by hand is kept whatever wax is chosen", () => {
  assert.equal(ironForWax("135", wax(145), wax(130)), "135");
  assert.equal(ironForWax("135", undefined, wax(130)), "135");
});

test("methodForWax: a liquid or spray is never ironed", () => {
  assert.equal(methodForWax({ category: "fluorocarbon", form: "liquid" }), "liquid");
  assert.equal(methodForWax({ category: "liquid_glider", form: "liquid" }), "liquid");
  assert.equal(methodForWax({ category: "skin_care", form: "spray" }), "spray");
});

test("methodForWax: a roto-wool wax is brushed in, an ironed one ironed", () => {
  assert.equal(methodForWax({ category: "synthetic", form: "block", roto_wool: true }), "brush");
  assert.equal(methodForWax({ category: "hydrocarbon", form: "block" }), "iron");
});

test("methodForWax: says nothing when the wax does not say", () => {
  assert.equal(methodForWax({ category: "kick_wax", form: "tube" }), null);
  assert.equal(methodForWax(undefined), null);
});
