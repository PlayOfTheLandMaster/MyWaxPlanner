import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { panel } from "@/components/fold";
import { pageMain } from "@/components/ui";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/learn/load";
import { loadPaymentMode } from "@/lib/payments/load";
import { readSetup } from "@/lib/payments/mode";
import { loadUsage } from "@/lib/admin/load";
import { readCatalogue } from "@/lib/payments/catalogue";
import { CURRENT, type SubscriptionRow } from "@/lib/payments/mine";
import { stripeClient } from "@/lib/payments/stripe";
import { PLAN_LABELS } from "@/lib/plans/plan";
import { readerTimeZone } from "@/lib/reader-zone";
import { SetUpButton } from "./set-up-button";
import { ModeSwitch } from "./mode-switch";

export const metadata: Metadata = { title: "Payments · My Wax Planner" };

/** The switch for paid plans, and what is still to set up. It says whether a secret is set, never what it is. */
export default function PaymentsPage() {
  return (
    <main className={pageMain}>
      <div>
        <BackLink fallback="/account/admin" />
        <h1 className="text-2xl font-bold">Payments</h1>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Payments />
      </Suspense>
    </main>
  );
}

async function Payments() {
  const supabase = await createClient();
  if (!(await isAdmin(supabase))) notFound();
  const setup = readSetup(process.env);
  const [mode, plans] = await Promise.all([loadPaymentMode(supabase), setup.stripeKey ? plansInStripe() : null]);
  const rows: [string, string, boolean][] = [
    ["Stripe key", setup.stripeKey === "live" ? "Live: real cards" : setup.stripeKey === "test" ? "Test: made-up cards only" : "Not set", setup.stripeKey !== null],
    ["Messages from Stripe", setup.webhook ? "Set" : "Not set", setup.webhook],
    ["Database key", setup.database ? "Set" : "Not set", setup.database],
    ["Plans in Stripe", plans ?? "After the Stripe key", plans === "Ready"],
  ];
  return (
    <>
      <section aria-labelledby="switch" className="flex flex-col gap-2">
        <h2 id="switch" className="text-xl font-semibold">
          Paid plans
        </h2>
        <ModeSwitch mode={mode} />
      </section>
      <section aria-labelledby="setup" className="flex flex-col gap-2">
        <h2 id="setup" className="text-xl font-semibold">
          What is set up
        </h2>
        <dl className={panel}>
          {rows.map(([name, value, ok]) => (
            <div key={name} className="flex min-h-14 items-center justify-between gap-3 px-4 py-2">
              <dt>{name}</dt>
              <dd className={ok ? "" : "font-semibold text-danger"}>{value}</dd>
            </div>
          ))}
        </dl>
        {setup.stripeKey && plans !== "Ready" && <SetUpButton />}
      </section>
      <Purchases supabase={supabase} />
    </>
  );
}

async function plansInStripe(): Promise<string> {
  try {
    return (await readCatalogue(stripeClient())).ready ? "Ready" : "Not set up";
  } catch (e) {
    console.error(`Could not read the plans in Stripe: ${e instanceof Error ? e.message : e}`);
    return "Stripe did not answer";
  }
}

const STATUS: Record<string, string> = { active: "Paid", trialing: "Trial", past_due: "Card refused, trying again", canceled: "Ended", unpaid: "Unpaid" };

/** Who has bought a plan, newest first. A row opens that customer in Stripe, where a refund is made. */
async function Purchases({ supabase }: { supabase: SupabaseClient }) {
  const [bought, usage, tz] = await Promise.all([
    supabase
      .from("payment_subscriptions")
      .select("id,user_id,customer_id,plan,status,live,paid_until,ends_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .limit(200),
    loadUsage(supabase),
    readerTimeZone(),
  ]);
  if (bought.error) throw new Error(`The purchases could not be loaded: ${bought.error.message}`);
  const rows = bought.data as (SubscriptionRow & { user_id: string | null })[];
  const emails = new Map(usage?.rows.map((u) => [u.user_id, u.email]));
  const day = (d: string) => new Intl.DateTimeFormat("en-CA", { dateStyle: "medium", timeZone: tz }).format(new Date(d));
  return (
    <section aria-labelledby="bought" className="flex flex-col gap-2">
      <h2 id="bought" className="text-xl font-semibold">
        Purchases
      </h2>
      {rows.length === 0 ? (
        <p className="rounded-2xl border border-line bg-surface p-4 text-muted">Nobody has bought a plan yet.</p>
      ) : (
        <ul className={panel}>
          {rows.map((r) => (
            <li key={r.id}>
              <a
                href={`https://dashboard.stripe.com/${r.live ? "" : "test/"}customers/${encodeURIComponent(r.customer_id)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-14 items-center gap-3 px-4 py-2 active:bg-tile"
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-semibold">{r.user_id ? (emails.get(r.user_id) ?? "Unknown account") : "Account deleted"}</span>
                  <span className="text-sm text-muted">
                    {PLAN_LABELS[r.plan]} · {STATUS[r.status] ?? r.status}
                    {CURRENT.includes(r.status) && (r.ends_at ? ` · ends ${day(r.ends_at)}` : ` · renews ${day(r.paid_until)}`)}
                    {!r.live && " · test, not counted"}
                  </span>
                </span>
                <span className="shrink-0 text-sm text-link">Stripe ↗</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      {(bought.count ?? 0) > rows.length && (
        <p className="rounded-lg border border-line bg-surface p-3 text-sm">The newest {rows.length} of {bought.count}. Stripe has them all.</p>
      )}
      <p className="rounded-lg border border-line bg-surface p-3 text-sm">To refund someone, tap their row, open the payment in Stripe and choose Refund. A refund does not end the plan: cancel that there too.</p>
    </section>
  );
}
