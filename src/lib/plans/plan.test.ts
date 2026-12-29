import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PLAN_LABELS, planLabel } from "./plan";

test("an account with no row is on a trial", () => {
  assert.equal(planLabel(undefined), "Trial");
});

test("free wins over the plan", () => {
  assert.equal(planLabel({ plan: "trial", free: true }), "Free");
  assert.equal(planLabel({ plan: "family", free: false }), "Family");
});

test("every plan the database allows has a label", () => {
  const sql = readFileSync("supabase/migrations/20261296000000_account_plans.sql", "utf8");
  const keys = /plan in \(([^)]*)\)/.exec(sql)![1].split(",").map((k) => k.trim().replaceAll("'", ""));
  assert.deepEqual(Object.keys(PLAN_LABELS), keys);
});
