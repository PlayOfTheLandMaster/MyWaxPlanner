"use server";

import { headers } from "next/headers";
import { currentUser } from "@/lib/auth/current-user";
import { originFrom } from "@/lib/feedback/links";
import { readCatalogue } from "./catalogue";
import { loadMyPayments } from "./load";
import { customerOf } from "./mine";
import { readSetup } from "./mode";
import { isPaidPlan } from "./plans";
import { stripeClient } from "./stripe";

/** Where to go next, on Stripe's own site, or why not. */
export type Next = { url: string } | { error: string };

const DOWN: Next = { error: "Stripe could not be reached. Nothing was charged. Try again in a minute." };

/** Opens Stripe's payment page for a plan. The card is typed there: this app never sees it. */
export async function startCheckout(plan: string): Promise<Next> {
  const [user, mine] = await Promise.all([currentUser(), loadMyPayments()]);
  if (!user || !mine) return { error: "Sign in again first." };
  if (!isPaidPlan(plan) || !mine.offered) return { error: "Paid plans are not on sale." };
  if (mine.failed) return { error: "Your account could not be read. Reload the page and try again." };
  if (mine.subscription) return { error: "You already have a plan. To change it, tap Manage my plan." };
  const live = readSetup(process.env).stripeKey === "live";
  try {
    const stripe = stripeClient();
    const price = (await readCatalogue(stripe)).prices[plan];
    if (!price) return { error: "This plan is not ready to buy yet." };
    const page = `${originFrom(await headers())}/account/plan`;
    const customer = customerOf(mine.rows, live);
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price, quantity: 1 }],
      client_reference_id: user.id,
      ...(customer ? { customer } : { customer_email: user.email }),
      // How each of Stripe's messages says whose plan it is.
      subscription_data: { metadata: { user_id: user.id } },
      billing_address_collection: "required",
      custom_text: { submit: { message: "Renews each year until you cancel. Full refund if you ask within 14 days." } },
      success_url: `${page.replace(/\/account\/plan$/, "")}/api/stripe/return?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: page,
    });
    return session.url ? { url: session.url } : DOWN;
  } catch (e) {
    console.error(`Could not open Stripe's payment page: ${e instanceof Error ? e.message : e}`);
    return DOWN;
  }
}

/** Opens Stripe's page for changing the card or plan, receipts and cancelling. Works with the switch off. */
export async function openPortal(): Promise<Next> {
  const mine = await loadMyPayments();
  if (!mine?.subscription) return { error: "No plan was found to manage. Reload the page and try again." };
  try {
    const stripe = stripeClient();
    const { portal } = await readCatalogue(stripe);
    const session = await stripe.billingPortal.sessions.create({
      customer: mine.subscription.customer,
      ...(portal ? { configuration: portal } : {}),
      return_url: `${originFrom(await headers())}/account/plan`,
    });
    return { url: session.url };
  } catch (e) {
    console.error(`Could not open Stripe's Manage page: ${e instanceof Error ? e.message : e}`);
    return { error: "Stripe could not be reached. Nothing was changed. Try again in a minute." };
  }
}
