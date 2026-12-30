// The plans an account can be on (the owner's decisions of 29 December 2026,
// CLAUDE.md, Plans and fees). The trial's limits are in limits.ts and the database.

export type AccountPlan = { user_id: string; plan: string; free: boolean; shop: boolean; labels: boolean; scan: boolean };

/** The keys are the database's (account_plans.plan's check): change both together. */
export const PLAN_LABELS: Record<string, string> = {
  trial: "Trial",
  individual: "Individual",
  family: "Family",
  club: "Club, up to 100 skiers",
  club_large: "Club, over 100 skiers",
  shop: "Shop",
};
