import { isPaidPlan, type PaidPlan } from "./plans";

// The plan someone is paying for, from their rows of payment_subscriptions.

export type SubscriptionRow = {
  id: string;
  customer_id: string;
  plan: string;
  status: string;
  live: boolean;
  paid_until: string;
  ends_at: string | null;
};

export type MySubscription = {
  plan: PaidPlan;
  live: boolean;
  customer: string;
  /** renews: paid and going on; ends: cancelled, to the end of its year; card: the card was refused and Stripe is trying again. */
  state: "renews" | "ends" | "card";
  /** When it renews or ends. */
  date: string;
};

/** Paid for, or being retried. The database counts the same three (record_subscription). */
export const CURRENT = ["active", "trialing", "past_due"];

/** The one to show and manage: of the world Stripe's key belongs to, the largest plan first. */
export function mySubscription(rows: SubscriptionRow[], live: boolean): MySubscription | null {
  const size = (p: string) => ["individual", "family", "club", "club_large", "shop"].indexOf(p);
  const row = rows.filter((r) => r.live === live && CURRENT.includes(r.status)).sort((a, b) => size(b.plan) - size(a.plan))[0];
  if (!row || !isPaidPlan(row.plan)) return null;
  return {
    plan: row.plan,
    live: row.live,
    customer: row.customer_id,
    state: row.status === "past_due" ? "card" : row.ends_at ? "ends" : "renews",
    date: row.ends_at ?? row.paid_until,
  };
}

/** Stripe's id for this person, so a second purchase joins the first. Test and real customers are apart. */
export function customerOf(rows: SubscriptionRow[], live: boolean): string | null {
  return rows.find((r) => r.live === live)?.customer_id ?? null;
}
