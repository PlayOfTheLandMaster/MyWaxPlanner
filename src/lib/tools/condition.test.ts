import { test } from "node:test";
import assert from "node:assert/strict";
import { usableTool } from "./condition";

test("a tool that needs replacing is not used in a plan", () => {
  assert.equal(usableTool("replace"), false);
});

test("new, good, worn and no condition chosen all count as owned", () => {
  for (const c of ["new", "good", "worn", null, undefined, ""]) assert.equal(usableTool(c), true, String(c));
});
