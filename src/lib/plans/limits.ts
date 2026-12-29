// What the free trial or a paid plan still allows, for the screens (the
// owner's decisions of 29 December 2026). The database decides and refuses (my_plan and
// enforce_plan in 20261301000000_paid_plan_limits.sql); the numbers come from
// there, never from here, so they are set in one place.

import { PLAN_LABELS } from "./plan";

export type MyPlan = {
  /** trial, or the plan being paid for. */
  plan: string;
  /** The paid plan that stopped, when nothing is being paid for now. */
  lapsed: { plan: string; at: string } | null;
  readOnly: boolean;
  /** A club's or shop's larger trial. */
  team: boolean;
  endsAt: string | null;
  /** Null where there is no limit. */
  max: { skis: number | null; skiers: number | null; glide: number | null; grip: number | null; waxes: number | null };
  used: { skis: number; skiers: number; glide: number; grip: number };
};

export type LimitKind = "skis" | "waxes" | "skiers";

/** my_plan()'s reply. Null means no limits: a free account, the largest plans, the admin, or limits not switched on. */
export function readMyPlan(v: unknown): MyPlan | null {
  if (!v || typeof v !== "object") return null;
  const d = v as Record<string, unknown>;
  const used = d.used as Record<string, unknown> | undefined;
  if (d.limited !== true || !used) return null;
  const n = (x: unknown) => (typeof x === "number" ? x : 0);
  const orNull = (x: unknown) => (typeof x === "number" ? x : null);
  return {
    plan: typeof d.plan === "string" ? d.plan : "trial",
    lapsed: typeof d.lapsed_plan === "string" && typeof d.lapsed_at === "string" ? { plan: d.lapsed_plan, at: d.lapsed_at } : null,
    readOnly: d.read_only === true,
    team: d.team === true,
    endsAt: typeof d.ends_at === "string" ? d.ends_at : null,
    max: { skis: orNull(d.max_skis), skiers: orNull(d.max_skiers), glide: orNull(d.max_glide), grip: orNull(d.max_grip), waxes: orNull(d.max_waxes) },
    used: { skis: n(used.skis), skiers: n(used.skiers), glide: n(used.glide), grip: n(used.grip) },
  };
}

export type Count = { label: string; used: number; max: number };

/**
 * The counts for one kind of thing, and none where it has no limit: glide and
 * grip apart on a person's trial, together on a club's or shop's.
 */
export function countsFor(p: MyPlan, kind: LimitKind): Count[] {
  const count = (label: string, used: number, max: number | null): Count[] => (max === null ? [] : [{ label, used, max }]);
  if (kind === "skis") return count("Pairs of skis", p.used.skis, p.max.skis);
  if (kind === "skiers") return count("Skiers besides you", p.used.skiers, p.max.skiers);
  if (p.max.glide === null || p.max.grip === null) return count("Glide and grip waxes", p.used.glide + p.used.grip, p.max.waxes);
  return [...count("Glide waxes", p.used.glide, p.max.glide), ...count("Grip waxes", p.used.grip, p.max.grip)];
}

/** "free trial", or "Family plan" (without the club's size, which is said beside it). */
export function planName(p: MyPlan): string {
  return p.plan === "trial" ? "free trial" : `${PLAN_LABELS[p.plan]?.split(",")[0]} plan`;
}

/** What has ended, once read only: "free trial", or the paid plan that stopped. */
export function endedName(p: MyPlan): string {
  return p.lapsed ? planName({ ...p, plan: p.lapsed.plan }) : "free trial";
}

/** Whether nothing more of this kind can be added. */
export function isFull(p: MyPlan, kind: LimitKind): boolean {
  const counts = countsFor(p, kind);
  return p.readOnly || (counts.length > 0 && counts.every((c) => c.used >= c.max));
}

/** "Pairs of skis: 1 of 2 · …", for the line on an Add screen. */
export function countLine(p: MyPlan, kind: LimitKind): string {
  return countsFor(p, kind)
    .map((c) => `${c.label}: ${c.used} of ${c.max}`)
    .join(" · ");
}

/** The database's own code for "past a limit, or the trial is over" (enforce_plan). */
export const PLAN_REFUSAL = "WX001";
export function isPlanRefusal(error: { code?: string } | null | undefined): boolean {
  return error?.code === PLAN_REFUSAL;
}
