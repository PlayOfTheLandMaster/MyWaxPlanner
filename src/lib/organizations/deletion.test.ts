import test from "node:test";
import assert from "node:assert/strict";
import { deletionSummary } from "./deletion";

const none = { skiers: 0, staff: 0, trips: 0, contact: false, notes: false, logo: false };

test("an empty organization loses only itself, and skiers are still said to be kept", () => {
  const s = deletionSummary(none);
  assert.deepEqual(s.lost, ["The organization and its name"]);
  assert.match(s.kept[0], /Every skier/);
  assert.equal(s.kept.length, 2);
});

test("a full one names each thing, with its number", () => {
  const s = deletionSummary({ skiers: 12, staff: 1, trips: 2, contact: true, notes: true, logo: true });
  assert.deepEqual(s.lost, [
    "The organization and its name, contact details, notes, logo",
    "Who was in it: the role and group of 12 skiers",
    "Its staff list: 1 person",
  ]);
  assert.match(s.kept[0], /The 12 skiers/);
  assert.match(s.kept[1], /^2 trips and races/);
});

test("one skier and one trip read as one", () => {
  const s = deletionSummary({ ...none, skiers: 1, trips: 1 });
  assert.match(s.lost[1], /1 skier$/);
  assert.match(s.kept[0], /^The skier,/);
  assert.match(s.kept[1], /^1 trip or race,/);
});

test("ski labels stop working, and it says so", () => {
  assert.match(deletionSummary({ ...none, labels: 2 }).lost[1], /^2 ski labels: scanning one will say it is not in use$/);
});
