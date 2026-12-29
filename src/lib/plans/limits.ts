// What the free trial still allows, for the screens (the owner's decisions of
// 29 December 2026). The database decides and refuses (my_plan and
// enforce_plan in 20261297000000_trial_limits.sql); the numbers come from
// there, never from here, so they are set in one place.

export type MyPlan = {
  readOnly: boolean;
  /** A club's or shop's larger trial. */
  team: boolean;
  endsAt: string | null;
  max: { skis: number; skiers: number; glide: number | null; grip: number | null; waxes: number };
  used: { skis: number; skiers: number; glide: number; grip: number };
};

export type LimitKind = "skis" | "waxes" | "skiers";

/** my_plan()'s reply. Null means no limits: a free or paid account, the admin, or limits not switched on. */
export function readMyPlan(v: unknown): MyPlan | null {
  if (!v || typeof v !== "object") return null;
  const d = v as Record<string, unknown>;
  const used = d.used as Record<string, unknown> | undefined;
  if (d.limited !== true || !used) return null;
  const n = (x: unknown) => (typeof x === "number" ? x : 0);
  const orNull = (x: unknown) => (typeof x === "number" ? x : null);
  return {
    readOnly: d.read_only === true,
    team: d.team === true,
    endsAt: typeof d.ends_at === "string" ? d.ends_at : null,
    max: { skis: n(d.max_skis), skiers: n(d.max_skiers), glide: orNull(d.max_glide), grip: orNull(d.max_grip), waxes: n(d.max_waxes) },
    used: { skis: n(used.skis), skiers: n(used.skiers), glide: n(used.glide), grip: n(used.grip) },
  };
}

export type Count = { label: string; used: number; max: number };

/** The counts for one kind of thing: glide and grip apart on a person's trial, together on a club's or shop's. */
export function countsFor(p: MyPlan, kind: LimitKind): Count[] {
  if (kind === "skis") return [{ label: "Pairs of skis", used: p.used.skis, max: p.max.skis }];
  if (kind === "skiers") return [{ label: "Skiers besides you", used: p.used.skiers, max: p.max.skiers }];
  if (p.max.glide === null || p.max.grip === null) return [{ label: "Glide and grip waxes", used: p.used.glide + p.used.grip, max: p.max.waxes }];
  return [
    { label: "Glide waxes", used: p.used.glide, max: p.max.glide },
    { label: "Grip waxes", used: p.used.grip, max: p.max.grip },
  ];
}

/** Whether nothing more of this kind can be added. */
export function isFull(p: MyPlan, kind: LimitKind): boolean {
  return p.readOnly || countsFor(p, kind).every((c) => c.used >= c.max);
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
