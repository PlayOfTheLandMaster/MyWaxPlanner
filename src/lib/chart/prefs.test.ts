import { test } from "node:test";
import assert from "node:assert/strict";
import { isChartKey, readChartPref, withChartPref } from "./prefs";

test("reads one chart's columns and order", () => {
  const all = { "wax.historyChart": { columns: ["date", "venue"], order: ["date", "venue", "skis"] } };
  assert.deepEqual(readChartPref(all, "wax.historyChart"), { columns: ["date", "venue"], order: ["date", "venue", "skis"] });
  assert.equal(readChartPref(all, "wax.skiChart"), null);
});

test("nothing usable reads as no choice", () => {
  assert.equal(readChartPref(null, "wax.skiChart"), null);
  assert.equal(readChartPref([], "wax.skiChart"), null);
  assert.equal(readChartPref({ "wax.skiChart": "ski" }, "wax.skiChart"), null);
  assert.equal(readChartPref({ "wax.skiChart": {} }, "wax.skiChart"), null);
});

test("keeps only plain column keys, once each", () => {
  const all = { "wax.skiChart": { columns: ["ski", 3, "ski", "<b>", "", "length_cm"] } };
  assert.deepEqual(readChartPref(all, "wax.skiChart"), { columns: ["ski", "length_cm"] });
});

test("an empty list is kept: it is a choice", () => {
  assert.deepEqual(readChartPref({ "wax.skiChart": { columns: [] } }, "wax.skiChart"), { columns: [] });
});

test("replacing one chart keeps the other and drops unknown charts", () => {
  const all = { "wax.historyChart": { columns: ["date"] }, "wax.other": { columns: ["x"] } };
  assert.deepEqual(withChartPref(all, "wax.skiChart", { order: ["skier", "ski"] }), {
    "wax.historyChart": { columns: ["date"] },
    "wax.skiChart": { order: ["skier", "ski"] },
  });
});

test("only the two charts' keys are accepted", () => {
  assert.equal(isChartKey("wax.historyChart"), true);
  assert.equal(isChartKey("wax.skiChart"), true);
  assert.equal(isChartKey("wax.historyChartColumns"), false);
  assert.equal(isChartKey(1), false);
});
