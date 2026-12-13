import { test } from "node:test";
import assert from "node:assert/strict";
import { addable, boxHref, boxOrder } from "./quick";

test("boxHref keeps the search and the open box, and marks what was added", () => {
  assert.equal(boxHref({}), "/wax-box");
  assert.equal(boxHref({ q: "  swix blue ", box: "b1", added: ["u1", "u2"] }), "/wax-box?q=swix+blue&box=b1&added=u1&added=u2");
});

test("boxOrder puts discontinued waxes at the foot, A to Z within each part", () => {
  const row = (brand: string, name: string, discontinued = false) => ({ discontinued, product: { name, brand: { name: brand } } });
  const sorted = boxOrder([row("Swix", "VP45", true), row("Toko", "Blue"), row("Rex", "Green"), row("Holmenkol", "Old", true)]);
  assert.deepEqual(
    sorted.map((r) => r.product.name),
    ["Green", "Blue", "Old", "VP45"],
  );
});

test("addable leaves out what is owned, or with a box open only what is in that box", () => {
  const owned = new Map([
    ["p1", "u1"],
    ["p2", "u2"],
  ]);
  assert.deepEqual([...addable(owned, null)].sort(), ["p1", "p2"]);
  assert.deepEqual([...addable(owned, new Set(["u2"]))], ["p2"]);
});
