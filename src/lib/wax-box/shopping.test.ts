import { test } from "node:test";
import assert from "node:assert/strict";
import { shoppingList } from "./shopping";

const wax = (brand: string, name: string, amount_left: string) => ({ amount_left, product: { name, brand: { name: brand } } });

test("empty first, then low, each by name; full and half are left out", () => {
  const list = shoppingList([
    wax("Vauhti", "Clean & Glide", "low"),
    wax("Swix", "TS6 Turbo", "empty"),
    wax("Rex", "Blue Klister", "low"),
    wax("Toko", "Base", "full"),
    wax("Star", "NEXT", "half"),
  ]);
  assert.deepEqual(list.empty.map((r) => r.product.name), ["TS6 Turbo"]);
  assert.deepEqual(list.low.map((r) => r.product.name), ["Blue Klister", "Clean & Glide"]);
});
