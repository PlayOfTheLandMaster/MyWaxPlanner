import assert from "node:assert/strict";
import { test } from "node:test";
import { findCustomers, looksLikeId } from "./find-customer";

const all = [
  { id: "1", name: "Anna Berg", customer_id: "C-1042" },
  { id: "2", name: "Joanna Lee", customer_id: "C-10" },
  { id: "3", name: "Marc Dubois", customer_id: null },
  { id: "4", name: "Élodie Côté", customer_id: "2210" },
];
const ids = (typed: string) => findCustomers(all, typed).map((c) => c.id);

test("part of a name finds the customer, a name starting that way first", () => {
  assert.deepEqual(ids("ann"), ["1", "2"]);
  assert.deepEqual(ids("ber an"), ["1"]);
  assert.deepEqual(ids("dub"), ["3"]);
});
test("capitals and accents do not matter", () => {
  assert.deepEqual(ids("elodie COTE"), ["4"]);
});
test("part of an ID finds it, the whole ID first", () => {
  assert.deepEqual(ids("c-10"), ["2", "1"]);
  assert.deepEqual(ids("221"), ["4"]);
});
test("nothing typed, or nobody, lists nobody", () => {
  assert.deepEqual(ids("  "), []);
  assert.deepEqual(ids("zoe"), []);
});
test("a name is never taken for a new Customer ID", () => {
  assert.equal(looksLikeId("Anna"), false);
  assert.equal(looksLikeId("C-1042"), true);
});
