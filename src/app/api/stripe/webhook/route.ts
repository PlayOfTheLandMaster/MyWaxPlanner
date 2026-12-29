import type Stripe from "stripe";
import { readSetup } from "@/lib/payments/mode";
import { stripeClient, syncSubscription } from "@/lib/payments/stripe";
import { subscriptionIn } from "@/lib/payments/subscription";

/**
 * Where Stripe says a subscription changed. Open to anyone (isPublicPath), so
 * the signature is the lock: it is checked against the text exactly as sent,
 * before anything in it is read. It goes on working with the switch off, since
 * people who have paid still renew and cancel.
 */
export async function POST(request: Request) {
  const setup = readSetup(process.env);
  if (!setup.stripeKey || !setup.webhook || !setup.database) return new Response("Not set up", { status: 404 });
  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("No signature", { status: 400 });

  const stripe = stripeClient();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(await request.text(), signature, process.env.STRIPE_WEBHOOK_SECRET!.trim());
  } catch {
    return new Response("Bad signature", { status: 400 });
  }

  const id = subscriptionIn(event);
  if (!id) return new Response("Ignored");
  try {
    const ours = await syncSubscription(stripe, id);
    if (!ours) console.warn(`Stripe subscription ${id} names no account or plan of this app: ignored`);
    return new Response(ours ? "Recorded" : "Ignored");
  } catch (e) {
    // Anything but a 2xx and Stripe sends it again, for up to three days.
    console.error(`Stripe message ${event.id} failed: ${e instanceof Error ? e.message : e}`);
    return new Response("Failed", { status: 500 });
  }
}
