import { test } from "node:test";
import assert from "node:assert/strict";
import { pickedIds, readPicked, togglePicked } from "./picked";

const a = "0b7c2c1e-1111-4222-8333-944455556666";
const b = "0b7c2c1e-1111-4222-8333-944455556667";

test("ticked waxes kept in the tab are read back safely", () => {
  assert.deepEqual(readPicked(null), []);
  assert.deepEqual(readPicked("junk"), []);
  assert.deepEqual(
    readPicked([{ id: a, label: "Swix VP45" }, { id: a, label: "again" }, { id: "nope", label: "x" }, { id: b }, 7]),
    [
      { id: a, label: "Swix VP45" },
      { id: b, label: "A wax" },
    ],
  );
});

test("a tick toggles, and the form's ids are checked", () => {
  const one = togglePicked([], { id: a, label: "A" });
  assert.deepEqual(one, [{ id: a, label: "A" }]);
  assert.deepEqual(togglePicked(one, { id: a, label: "A" }), []);
  assert.deepEqual(pickedIds([a, b, a, "x", 3]), [a, b]);
});
