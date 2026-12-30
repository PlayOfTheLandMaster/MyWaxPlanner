import assert from "node:assert/strict";
import { test } from "node:test";
import { moreButtons } from "./more";

test("a long table offers the next 50, then what is left, and nothing once all are shown", () => {
  assert.deepEqual(moreButtons(49, 50), { next: 0, all: false });
  assert.deepEqual(moreButtons(50, 50), { next: 0, all: false });
  assert.deepEqual(moreButtons(92, 50), { next: 42, all: false });
  assert.deepEqual(moreButtons(1200, 50), { next: 50, all: true });
  assert.deepEqual(moreButtons(120, 100), { next: 20, all: false });
});
