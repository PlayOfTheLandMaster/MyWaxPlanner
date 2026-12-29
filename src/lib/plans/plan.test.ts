import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PLAN_LABELS } from "./plan";

test("every plan the database allows has a label", () => {
  const sql = readFileSync("supabase/migrations/20261296000000_account_plans.sql", "utf8");
  const keys = /plan in \(([^)]*)\)/.exec(sql)![1].split(",").map((k) => k.trim().replaceAll("'", ""));
  assert.deepEqual(Object.keys(PLAN_LABELS), keys);
});
