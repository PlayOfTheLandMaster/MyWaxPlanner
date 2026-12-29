// The plans an account can be on (the owner's decisions of 29 December 2026,
// CLAUDE.md, Plans and fees). Recorded only: nothing is limited by them yet.

export type AccountPlan = { user_id: string; plan: string; free: boolean };

/** The keys are the database's (account_plans.plan's check): change both together. */
export const PLAN_LABELS: Record<string, string> = {
  trial: "Trial",
  individual: "Individual",
  family: "Family",
  club: "Club, up to 100 skiers",
  club_large: "Club, over 100 skiers",
  shop: "Shop",
};

/** An account's plan in words. No row in account_plans means a trial that is not free. */
export function planLabel(row: Pick<AccountPlan, "plan" | "free"> | undefined): string {
  if (row?.free) return "Free";
  return PLAN_LABELS[row?.plan ?? "trial"] ?? "Trial";
}
