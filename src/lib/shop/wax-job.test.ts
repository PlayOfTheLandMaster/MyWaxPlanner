import test from "node:test";
import assert from "node:assert/strict";
import { readExpected, suggestionFor } from "./wax-job";

test("the expected temperature is optional, and read however a minus is typed", () => {
  assert.deepEqual(readExpected(""), { value: null });
  assert.deepEqual(readExpected(null), { value: null });
  assert.deepEqual(readExpected("-8"), { value: -8 });
  assert.deepEqual(readExpected("−7,5"), { value: -7.5 });
  assert.deepEqual(readExpected("-0"), { value: 0 });
  assert.ok("error" in readExpected("cold"));
  assert.ok("error" in readExpected("-80"));
});

test("a suggestion names only a wax in the box, and says when none covers the day", () => {
  const pick = (id: string | null) => ({ product: { user_product_id: id }, reasons: ["made for −5 to −10 °C"] });
  assert.deepEqual(suggestionFor({ pick: pick("w1"), boxFits: true }, -8), { waxId: "w1", note: "Made for −5 to −10 °C." });
  assert.match(suggestionFor({ pick: pick("w1"), boxFits: false }, -8).note, /closest/);
  assert.equal(suggestionFor({ pick: pick(null), boxFits: false }, -8).waxId, null);
  assert.equal(suggestionFor({ pick: null, boxFits: false }, -8).waxId, null);
  assert.equal(suggestionFor(undefined, -8).waxId, null);
});
