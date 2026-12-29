import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CATEGORY_GROUPS } from "@/lib/catalogue/labels";
import { countLine, countsFor, endedName, isFull, isPlanRefusal, PLAN_REFUSAL, planName, readMyPlan } from "./limits";

const reply = (over: Record<string, unknown> = {}, used: Record<string, number> = {}) => ({
  limited: true,
  read_only: false,
  team: false,
  ends_at: "2027-06-29T12:00:00+00:00",
  max_skis: 2,
  max_glide: 2,
  max_grip: 2,
  max_waxes: 4,
  max_skiers: 1,
  used: { skis: 1, skiers: 0, glide: 2, grip: 1, ...used },
  ...over,
});

test("no limits, or no reply, is no plan to show", () => {
  assert.equal(readMyPlan({ limited: false }), null);
  assert.equal(readMyPlan(null), null);
  assert.equal(readMyPlan({ limited: true }), null);
});

test("a person's trial counts glide and grip apart", () => {
  const p = readMyPlan(reply())!;
  assert.equal(countLine(p, "waxes"), "Glide waxes: 2 of 2 · Grip waxes: 1 of 2");
  assert.equal(isFull(p, "waxes"), false, "a grip wax still fits");
  assert.equal(isFull(readMyPlan(reply({}, { grip: 2 }))!, "waxes"), true);
  assert.equal(isFull(p, "skis"), false);
  assert.equal(isFull(readMyPlan(reply({}, { skis: 3 }))!, "skis"), true, "more than the limit, from before it, is full too");
});

test("a club's or shop's trial counts them together", () => {
  const p = readMyPlan(reply({ team: true, max_glide: null, max_grip: null, max_waxes: 10, max_skiers: 5 }))!;
  assert.equal(countLine(p, "waxes"), "Glide and grip waxes: 3 of 10");
});

test("a trial that is over is full whatever it holds", () => {
  assert.equal(isFull(readMyPlan(reply({ read_only: true }, { skis: 0 }))!, "skis"), true);
});

test("a paid plan counts only skiers, and names itself", () => {
  const family = readMyPlan(reply({ plan: "family", ends_at: null, max_skis: null, max_glide: null, max_grip: null, max_waxes: null, max_skiers: 5 }, { skis: 40 }))!;
  assert.deepEqual([countsFor(family, "skis"), countsFor(family, "waxes")], [[], []]);
  assert.equal(isFull(family, "skis"), false, "no limit is never full");
  assert.equal(countLine(family, "skiers"), "Skiers besides you: 0 of 5");
  assert.equal(planName(family), "Family plan");
  assert.equal(planName({ ...family, plan: "club" }), "Club plan");
});

test("what has ended is the trial, or the plan that lapsed", () => {
  assert.equal(endedName(readMyPlan(reply({ read_only: true }))!), "free trial");
  assert.equal(endedName(readMyPlan(reply({ read_only: true, plan: "trial", lapsed_plan: "club", lapsed_at: "2028-01-02T00:00:00Z" }))!), "Club plan");
});

const sql = readFileSync("supabase/migrations/20261301000000_paid_plan_limits.sql", "utf8");

test("the refusal's code is the database's", () => {
  assert.ok(sql.includes(`errcode = '${PLAN_REFUSAL}'`));
  assert.equal(isPlanRefusal({ code: PLAN_REFUSAL }), true);
  assert.equal(isPlanRefusal({ code: "23505" }), false);
  assert.equal(isPlanRefusal(null), false);
});

test("the database counts the same wax types as glide and grip as the app does", () => {
  for (const key of ["glide", "grip"]) {
    const listed = new RegExp(`when new\\.category in \\(([^)]*)\\) then '${key}'`).exec(sql)![1].match(/[a-z_]+/g)!;
    assert.deepEqual([...listed].sort(), [...CATEGORY_GROUPS.find((g) => g.key === key)!.categories].sort());
  }
});
