import type Stripe from "stripe";
import { PLAN_LABELS } from "@/lib/plans/plan";
import { PAID_PLANS, PRICE_CENTS, type PaidPlan } from "./plans";

// The five plans as Stripe holds them: a product and a yearly price each, and
// the settings of the page where a customer manages their own. Set-up is one
// button on Admin → Payments; pressing it again only puts right what differs.

export const lookupKey = (p: PaidPlan) => `waxplanner_${p}_yearly`;
const productId = (p: PaidPlan) => `waxplanner_${p}`;
const APP = "my-wax-planner";

type Price = Pick<Stripe.Price, "id" | "unit_amount" | "currency" | "recurring" | "metadata" | "lookup_key" | "active">;

/** Whether a price in Stripe is what the screens say: the amount, each year, in Canadian dollars. */
export function isRightPrice(p: PaidPlan, price: Price | undefined): price is Price {
  return (
    price !== undefined &&
    price.active &&
    price.unit_amount === PRICE_CENTS[p] &&
    price.currency === "cad" &&
    price.recurring?.interval === "year" &&
    price.recurring.interval_count === 1 &&
    price.metadata.plan === p
  );
}

export type Catalogue = {
  /** Only the prices that are right: one that differs from the screens is never sold. */
  prices: Partial<Record<PaidPlan, string>>;
  /** The settings of Stripe's Manage page. */
  portal: string | null;
  ready: boolean;
};

export async function readCatalogue(stripe: Stripe): Promise<Catalogue> {
  const [prices, portals] = await Promise.all([
    stripe.prices.list({ lookup_keys: PAID_PLANS.map(lookupKey), active: true, limit: 100 }),
    stripe.billingPortal.configurations.list({ active: true, limit: 100 }),
  ]);
  const right: Catalogue["prices"] = {};
  for (const p of PAID_PLANS) {
    const price = prices.data.find((x) => x.lookup_key === lookupKey(p));
    if (isRightPrice(p, price)) right[p] = price.id;
  }
  const portal = portals.data.find((c) => c.metadata?.app === APP)?.id ?? null;
  return { prices: right, portal, ready: portal !== null && PAID_PLANS.every((p) => right[p]) };
}

async function ensureProduct(stripe: Stripe, p: PaidPlan): Promise<string> {
  const id = productId(p);
  const name = `My Wax Planner: ${PLAN_LABELS[p]}`;
  try {
    await stripe.products.create({ id, name, metadata: { plan: p } });
  } catch (e) {
    if ((e as { code?: string }).code !== "resource_already_exists") throw e;
    await stripe.products.update(id, { name, active: true });
  }
  return id;
}

/** Makes what is missing. A changed price is a new one that takes over the lookup key; people already paying keep the old one. */
export async function setUpCatalogue(stripe: Stripe): Promise<void> {
  const found = await readCatalogue(stripe);
  const products = await Promise.all(
    PAID_PLANS.map(async (p) => {
      const product = await ensureProduct(stripe, p);
      const price =
        found.prices[p] ??
        (
          await stripe.prices.create({
            product,
            currency: "cad",
            unit_amount: PRICE_CENTS[p],
            recurring: { interval: "year" },
            lookup_key: lookupKey(p),
            transfer_lookup_key: true,
            metadata: { plan: p },
          })
        ).id;
      return { product, prices: [price] };
    }),
  );
  const settings = {
    business_profile: { headline: "My Wax Planner" },
    features: {
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      customer_update: { enabled: true, allowed_updates: ["address", "email", "name"] },
      // Cancelling keeps the plan to the end of the year paid for.
      subscription_cancel: { enabled: true, mode: "at_period_end" },
      // A larger plan starts now, for the difference; a smaller one when the year is up.
      subscription_update: {
        enabled: true,
        default_allowed_updates: ["price"],
        products,
        proration_behavior: "always_invoice",
        schedule_at_period_end: { conditions: [{ type: "decreasing_item_amount" }] },
      },
    },
    metadata: { app: APP },
  } satisfies Stripe.BillingPortal.ConfigurationCreateParams;
  if (found.portal) await stripe.billingPortal.configurations.update(found.portal, settings);
  else await stripe.billingPortal.configurations.create(settings);
}
