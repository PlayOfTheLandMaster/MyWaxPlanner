import { test } from "node:test";
import assert from "node:assert/strict";
import { readWaxesFor, showsTeam } from "./waxes-for";

test("only a known answer is read; not asked shows the team parts", () => {
  assert.equal(readWaxesFor("own"), "own");
  assert.equal(readWaxesFor("team"), "team");
  assert.equal(readWaxesFor("club"), null);
  assert.equal(readWaxesFor(null), null);
  assert.equal(showsTeam(null), true);
  assert.equal(showsTeam("team"), true);
  assert.equal(showsTeam("own"), false);
});
