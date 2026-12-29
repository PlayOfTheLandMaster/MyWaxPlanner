import type Stripe from "stripe";
import { isPaidPlan, type PaidPlan } from "./plans";

// A Stripe subscription, as record_subscription() keeps it.

export type SubscriptionRecord = {
  p_id: string;
  p_user: string;
  p_customer: string;
  p_plan: PaidPlan;
  p_status: string;
  p_live: boolean;
  p_paid_until: string;
  p_ends_at: string | null;
  p_seen: string;
};

const iso = (seconds: number) => new Date(seconds * 1000).toISOString();
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

type Sub = Pick<Stripe.Subscription, "id" | "customer" | "status" | "livemode" | "cancel_at" | "ended_at" | "metadata" | "items">;

/**
 * Null when it is not one of this app's: no account in its metadata, or a
 * price that names no plan. The plan is read from the price's metadata, not its
 * lookup key: a lookup key moves to the new price when a price changes, and
 * everyone still paying the old one would then seem to have no plan.
 */
export function subscriptionRecord(sub: Sub, seen: Date): SubscriptionRecord | null {
  const user = sub.metadata?.user_id;
  const item = sub.items.data[0];
  const plan = item?.price.metadata?.plan;
  if (!user || !UUID.test(user) || !item || !isPaidPlan(plan)) return null;
  const ends = sub.ended_at ?? sub.cancel_at;
  return {
    p_id: sub.id,
    p_user: user,
    p_customer: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
    p_plan: plan,
    p_status: sub.status,
    p_live: sub.livemode,
    p_paid_until: iso(item.current_period_end),
    p_ends_at: ends ? iso(ends) : null,
    p_seen: seen.toISOString(),
  };
}

/** The subscription a message is about, or null for one this app does not act on. */
export function subscriptionIn(event: Pick<Stripe.Event, "type" | "data">): string | null {
  // Paying, renewing, a failed card and cancelling each change the subscription, so its own messages are enough.
  return event.type.startsWith("customer.subscription.") ? (event.data.object as { id: string }).id : null;
}
