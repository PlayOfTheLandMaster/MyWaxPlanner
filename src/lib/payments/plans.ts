// What is sold, and what Stripe calls it. Prices are the owner's, of 29
// December 2026 (CLAUDE.md, Plans and fees): a year, in Canadian cents.

export const PAID_PLANS = ["individual", "family", "club", "club_large", "shop"] as const;
export type PaidPlan = (typeof PAID_PLANS)[number];

export const PRICE_CENTS: Record<PaidPlan, number> = {
  individual: 1995,
  family: 2995,
  club: 6995,
  club_large: 8995,
  shop: 9995,
};

export const isPaidPlan = (v: unknown): v is PaidPlan => typeof v === "string" && (PAID_PLANS as readonly string[]).includes(v);

/** "$19.95" */
export const priceText = (p: PaidPlan): string => `$${(PRICE_CENTS[p] / 100).toFixed(2)}`;
