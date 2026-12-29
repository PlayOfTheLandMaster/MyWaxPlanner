import "server-only";
import Stripe from "stripe";
import { createServiceClient } from "@/lib/supabase/server";
import { subscriptionRecord } from "./subscription";

/** Stripe, with the server's key. Throws when it is not set: check readSetup() first. */
export function stripeClient(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  return new Stripe(key, { maxNetworkRetries: 1, timeout: 15_000 });
}

/**
 * Asks Stripe how a subscription stands now and keeps that. Asking, rather than
 * believing the message that prompted it, is what makes a message that comes
 * twice, late or out of order harmless. False when it is not one of this app's.
 */
export async function syncSubscription(stripe: Stripe, id: string): Promise<boolean> {
  const seen = new Date();
  const record = subscriptionRecord(await stripe.subscriptions.retrieve(id), seen);
  if (!record) return false;
  const { error } = await createServiceClient().rpc("record_subscription", record);
  if (error) throw new Error(`Could not record subscription ${id}: ${error.message}`);
  return true;
}
