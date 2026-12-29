import { currentUser } from "@/lib/auth/current-user";
import { readSetup } from "@/lib/payments/mode";
import { stripeClient, syncSubscription } from "@/lib/payments/stripe";

/**
 * Where Stripe sends someone who has just paid. It asks Stripe about that
 * purchase at once, so the plan is there on the next screen instead of when
 * Stripe's own message arrives; if that fails, the message still does it.
 */
export async function GET(request: Request) {
  // Relative, so it stays on the address the browser used.
  const to = (paid: string) => new Response(null, { status: 303, headers: { Location: `/account/plan?paid=${paid}` } });
  const id = new URL(request.url).searchParams.get("session_id") ?? "";
  const [user, setup] = [await currentUser(), readSetup(process.env)];
  if (!/^cs_[A-Za-z0-9_]+$/.test(id) || !user || !setup.stripeKey || !setup.database) return to("wait");
  try {
    const stripe = stripeClient();
    const session = await stripe.checkout.sessions.retrieve(id);
    const sub = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
    if (session.client_reference_id !== user.id || session.status !== "complete" || !sub) return to("wait");
    return to((await syncSubscription(stripe, sub)) ? "1" : "wait");
  } catch (e) {
    console.error(`Could not confirm a purchase on return: ${e instanceof Error ? e.message : e}`);
    return to("wait");
  }
}
