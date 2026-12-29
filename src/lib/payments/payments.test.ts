import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { canBuy, modeRefusal, readSetup } from "./mode";
import { PAID_PLANS, PRICE_CENTS, priceText } from "./plans";
import { subscriptionIn, subscriptionRecord } from "./subscription";
import { isRightPrice, lookupKey, readCatalogue, setUpCatalogue } from "./catalogue";
import { customerOf, mySubscription, type SubscriptionRow } from "./mine";
import { PLAN_LABELS } from "../plans/plan";

const USER = "11111111-2222-3333-4444-555555555555";
const seen = new Date("2027-01-05T10:00:00Z");
type Sub = Parameters<typeof subscriptionRecord>[0];
const sub = (over: object = {}, plan: string | undefined = "family"): Sub =>
  ({
    id: "sub_1", customer: "cus_1", status: "active", livemode: true, cancel_at: null, ended_at: null, metadata: { user_id: USER },
    items: { data: [{ current_period_end: 1830000000, price: { metadata: plan ? { plan } : {} } }] },
    ...over,
  }) as unknown as Sub;

test("the switch: off always, only me with any key, on only with the live key", () => {
  const none = readSetup({});
  const all = (key: string) => readSetup({ STRIPE_SECRET_KEY: key, STRIPE_WEBHOOK_SECRET: "whsec_x", SUPABASE_SECRET_KEY: "s" });
  assert.equal(modeRefusal("off", none), null);
  assert.match(modeRefusal("admin", none)!, /not set up/);
  assert.equal(modeRefusal("admin", all("sk_test_1")), null);
  assert.match(modeRefusal("on", all("sk_test_1"))!, /test mode/);
  assert.equal(modeRefusal("on", all("rk_live_1")), null);
  assert.match(modeRefusal("on", readSetup({ STRIPE_SECRET_KEY: "sk_live_1", SUPABASE_SECRET_KEY: "s" }))!, /not set up/);
  assert.equal(readSetup({ STRIPE_SECRET_KEY: "pk_live_1" }).stripeKey, null, "the publishable key is the wrong one");
});

test("who is offered a plan", () => {
  assert.deepEqual([canBuy("off", true), canBuy("admin", true), canBuy("admin", false), canBuy("on", false)], [false, true, false, true]);
});

test("a subscription is kept with its plan, account and paid time", () => {
  const r = subscriptionRecord(sub(), seen)!;
  assert.deepEqual([r.p_id, r.p_user, r.p_customer, r.p_plan, r.p_status, r.p_live], ["sub_1", USER, "cus_1", "family", "active", true]);
  assert.equal(r.p_paid_until, new Date(1830000000000).toISOString());
  assert.equal(r.p_ends_at, null);
  assert.equal(subscriptionRecord(sub({ cancel_at: 1830000000 }), seen)!.p_ends_at, r.p_paid_until);
});

test("one that is not this app's is left alone", () => {
  assert.equal(subscriptionRecord(sub({ metadata: {} }), seen), null);
  assert.equal(subscriptionRecord(sub({ metadata: { user_id: "x' or 1=1" } }), seen), null);
  assert.equal(subscriptionRecord(sub({}, "gold"), seen), null);
  assert.equal(subscriptionRecord(sub({ items: { data: [] } }), seen), null);
});

test("only a subscription's own messages are acted on", () => {
  const e = (type: string) => ({ type, data: { object: { id: "sub_9" } } }) as unknown as Parameters<typeof subscriptionIn>[0];
  assert.equal(subscriptionIn(e("customer.subscription.updated")), "sub_9");
  assert.equal(subscriptionIn(e("invoice.paid")), null);
});

test("every plan sold has a price and a name, and the database knows it", () => {
  const sql = readFileSync("supabase/migrations/20261300000000_payments.sql", "utf8");
  for (const p of PAID_PLANS) {
    assert.ok(PRICE_CENTS[p] > 0 && PLAN_LABELS[p], p);
    assert.equal(sql.split(`'${p}'`).length - 1, 2, `${p}: once in the check, once in the order of size`);
  }
});

const row = (over: Partial<SubscriptionRow> = {}): SubscriptionRow => ({
  id: "sub_1", customer_id: "cus_1", plan: "family", status: "active", live: true, paid_until: "2028-01-01T00:00:00Z", ends_at: null, ...over,
});

test("your plan: the largest current one, of the world the key belongs to", () => {
  assert.equal(mySubscription([], true), null);
  assert.equal(mySubscription([row({ status: "canceled" }), row({ status: "incomplete" })], true), null);
  assert.equal(mySubscription([row({ live: false })], true), null, "a test purchase is not a plan");
  assert.equal(mySubscription([row(), row({ plan: "shop" })], true)!.plan, "shop");
  assert.equal(mySubscription([row()], true)!.state, "renews");
  assert.equal(mySubscription([row({ status: "past_due" })], true)!.state, "card");
  const ending = mySubscription([row({ ends_at: "2027-06-01T00:00:00Z" })], true)!;
  assert.deepEqual([ending.state, ending.date], ["ends", "2027-06-01T00:00:00Z"]);
  assert.equal(customerOf([row({ live: false, customer_id: "cus_t" }), row({ status: "canceled" })], true), "cus_1");
  assert.equal(customerOf([row({ live: false })], true), null);
});

test("a price in Stripe that is not what the screen says is never sold", () => {
  const price = { id: "p", active: true, unit_amount: 1995, currency: "cad", recurring: { interval: "year", interval_count: 1 }, metadata: { plan: "individual" }, lookup_key: "x" };
  const right = (over: object) => isRightPrice("individual", { ...price, ...over } as unknown as Parameters<typeof isRightPrice>[1]);
  assert.equal(right({}), true);
  for (const wrong of [{ unit_amount: 1996 }, { currency: "usd" }, { recurring: { interval: "month", interval_count: 1 } }, { metadata: {} }, { active: false }])
    assert.equal(right(wrong), false, JSON.stringify(wrong));
  assert.equal(isRightPrice("individual", undefined), false);
  assert.equal(priceText("individual"), "$19.95");
});

test("set-up makes the plans once, and a changed price is a new one", async () => {
  type P = { id: string; lookup_key: string; unit_amount: number; metadata: { plan: string }; active: boolean; currency: string; recurring: object };
  const prices: P[] = [], products = new Set<string>(), portals: { id: string; metadata: object }[] = [];
  const stripe = {
    prices: {
      list: async () => ({ data: prices.filter((p) => p.lookup_key) }),
      create: async (o: Omit<P, "id" | "active"> & { recurring: object }) => {
        for (const p of prices) if (p.lookup_key === o.lookup_key) p.lookup_key = "";
        const made = { ...o, id: `price_${prices.length}`, active: true, recurring: { ...o.recurring, interval_count: 1 } };
        prices.push(made);
        return made;
      },
    },
    products: {
      create: async (o: { id: string }) => {
        if (products.has(o.id)) throw Object.assign(new Error("exists"), { code: "resource_already_exists" });
        products.add(o.id);
      },
      update: async () => {},
    },
    billingPortal: {
      configurations: {
        list: async () => ({ data: portals }),
        create: async (o: { metadata: object }) => void portals.push({ id: "bpc_1", metadata: o.metadata }),
        update: async () => {},
      },
    },
  } as unknown as Parameters<typeof setUpCatalogue>[0];
  assert.equal((await readCatalogue(stripe)).ready, false);
  await setUpCatalogue(stripe);
  assert.equal((await readCatalogue(stripe)).ready, true);
  await setUpCatalogue(stripe);
  assert.deepEqual([prices.length, products.size, portals.length], [5, 5, 1], "a second press makes nothing");
  prices.find((p) => p.lookup_key === lookupKey("shop"))!.unit_amount = 5000;
  assert.equal((await readCatalogue(stripe)).ready, false);
  await setUpCatalogue(stripe);
  assert.deepEqual([(await readCatalogue(stripe)).ready, prices.length], [true, 6]);
});
