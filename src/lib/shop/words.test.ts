import assert from "node:assert/strict";
import { test } from "node:test";
import { backLabelFor, sayFor } from "./words";

test("a shop reads customer, everyone else skier", () => {
  assert.equal(sayFor(true, "Skiers: the skier's name, 2 skiers"), "Customers: the customer's name, 2 customers");
  assert.equal(sayFor(false, "Add a skier"), "Add a skier");
  assert.equal(sayFor(true, "Add skis, skied today"), "Add skis, skied today");
});

test("a shop goes back to Customers", () => {
  assert.equal(backLabelFor(true, "Organization"), "Customers");
  assert.equal(backLabelFor(true, "Skier"), "Customer");
  assert.equal(backLabelFor(false, "Team"), "Team");
});
