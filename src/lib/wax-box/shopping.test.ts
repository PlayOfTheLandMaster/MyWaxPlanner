import { test } from "node:test";
import assert from "node:assert/strict";
import { shoppingList, shoppingSummary, shoppingText } from "./shopping";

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

test("the copied text has a heading per part and skips an empty part", () => {
  const both = shoppingList([wax("Swix", "TS6", "empty"), wax("Rex", "Blue", "low")]);
  assert.equal(shoppingText(both), "Empty:\n- Swix TS6\n\nLow:\n- Rex Blue");
  assert.equal(shoppingText(shoppingList([wax("Rex", "Blue", "low")])), "Low:\n- Rex Blue");
});

test("the summary counts in words", () => {
  assert.equal(shoppingSummary(0), "Nothing low or empty");
  assert.equal(shoppingSummary(1), "1 wax low or empty");
  assert.equal(shoppingSummary(3), "3 waxes low or empty");
});
