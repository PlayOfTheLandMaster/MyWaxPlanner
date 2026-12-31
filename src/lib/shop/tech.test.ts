import assert from "node:assert/strict";
import { test } from "node:test";
import { readTech, techValue } from "./tech";

const staff = [
  { id: "s1", name: "Sam" },
  { id: "s2", name: "Kim" },
];
const kept = techValue("2026-12-31", "shop", "s2");

test("the tech picked today is found, by the name they have now", () => {
  assert.equal(readTech(kept, "2026-12-31", "shop", staff)?.name, "Kim");
  assert.equal(readTech(kept, "2026-12-31", "shop", [{ id: "s2", name: "Kim R." }])?.name, "Kim R.");
});

test("nobody is picked on a new day, at another shop, or once they have left", () => {
  assert.equal(readTech(kept, "2027-01-01", "shop", staff), null);
  assert.equal(readTech(kept, "2026-12-31", "other", staff), null);
  assert.equal(readTech(kept, "2026-12-31", "shop", [staff[0]]), null);
});

test("no cookie, or one that cannot be read, is nobody", () => {
  for (const raw of [undefined, "", "nonsense", "2026-12-31|shop", "2026-12-31|shop|"]) assert.equal(readTech(raw, "2026-12-31", "shop", staff), null);
});
