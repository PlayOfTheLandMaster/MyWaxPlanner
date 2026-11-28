import { test } from "node:test";
import assert from "node:assert/strict";
import { colderFirst } from "./ranges";

test("a range typed as the packaging prints it, warmer end first, is turned round", () => {
  const r = colderFirst({ published_temp_min_c: "-1", published_temp_max_c: "−10", old_snow_temp_min_c: "-2", old_snow_temp_max_c: "-8" });
  assert.equal(r.published_temp_min_c, "−10");
  assert.equal(r.published_temp_max_c, "-1");
  assert.equal(r.old_snow_temp_min_c, "-8");
  assert.equal(r.old_snow_temp_max_c, "-2");
});

test("a range already colder first, a half-filled range and text are left alone", () => {
  const record = { published_temp_min_c: "-10", published_temp_max_c: "-1", snow_temp_min_c: "-4", snow_temp_max_c: "", old_published_temp_min_c: "cold", old_published_temp_max_c: "-20" };
  assert.deepEqual(colderFirst(record), record);
});
