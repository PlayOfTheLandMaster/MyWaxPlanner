import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_WAXES, readAnswer, scanPrompt } from "./read";

test("a well-formed answer is kept, range turned colder end first", () => {
  const got = readAnswer({ waxes: [{ brand: "Swix", name: " V40 Blue Extra ", low_c: -1, high_c: -10, where: "top left", legible: "clear" }] });
  assert.deepEqual(got, [{ brand: "Swix", name: "V40 Blue Extra", low_c: -10, high_c: -1, where: "top left", legible: "clear" }]);
});

test("a range with one end, or out of reason, is no range", () => {
  const got = readAnswer({
    waxes: [
      { brand: "Rex", name: "Blue", low_c: -10, high_c: null, where: "", legible: "clear" },
      { brand: "Rex", name: "Red", low_c: -100, high_c: 2, where: "", legible: "clear" },
    ],
  });
  assert.equal(got[0].low_c, null);
  assert.equal(got[0].high_c, null);
  assert.equal(got[1].low_c, null);
});

test("anything malformed is dropped, and anything unsure is 'partly'", () => {
  const got = readAnswer({ waxes: [null, { name: "" }, { name: "KX45", brand: "", legible: "maybe" }] });
  assert.equal(got.length, 1);
  assert.equal(got[0].brand, null);
  assert.equal(got[0].legible, "partly");
  assert.deepEqual(readAnswer("nonsense"), []);
});

test("no more than the most a photo may hold", () => {
  const many = Array.from({ length: MAX_WAXES + 5 }, (_, i) => ({ name: `W${i}`, brand: null, low_c: null, high_c: null, where: "", legible: "clear" }));
  assert.equal(readAnswer({ waxes: many }).length, MAX_WAXES);
});

test("the prompt names the group and the known makers", () => {
  const s = scanPrompt("grip", ["Swix", "Rode"]);
  assert.match(s, /grip waxes/);
  assert.match(s, /Swix, Rode/);
});
