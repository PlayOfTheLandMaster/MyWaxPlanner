import { test } from "node:test";
import assert from "node:assert/strict";
import { inBox, readBoxName, sortBoxes } from "./boxes";

test("a box name is trimmed and must be 1 to 60 characters", () => {
  assert.deepEqual(readBoxName("  Race   box "), { name: "Race box" });
  assert.ok("error" in readBoxName("   "));
  assert.ok("error" in readBoxName("x".repeat(61)));
});

test("All my waxes keeps every wax; a box keeps only its own", () => {
  const waxes = [{ user_product_id: "a" }, { user_product_id: "b" }, { user_product_id: null }];
  assert.equal(inBox(waxes, null).length, 3);
  assert.deepEqual(inBox(waxes, { id: "x", name: "Race", items: ["b"] }), [{ user_product_id: "b" }]);
});

test("boxes are listed A to Z, ignoring case", () => {
  const names = sortBoxes([
    { id: "1", name: "travel", items: [] },
    { id: "2", name: "Race", items: [] },
  ]).map((b) => b.name);
  assert.deepEqual(names, ["Race", "travel"]);
});
