import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { panel } from "@/components/fold";
import { pageMain } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/learn/load";
import { loadPaymentMode } from "@/lib/payments/load";
import { readSetup } from "@/lib/payments/mode";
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
  const [mode, paying] = await Promise.all([
    loadPaymentMode(supabase),
    supabase
      .from("payment_subscriptions")
      .select("id", { count: "exact", head: true })
      .eq("live", true)
      .in("status", ["active", "trialing", "past_due"]),
  ]);
  const setup = readSetup(process.env);
  const rows: [string, string, boolean][] = [
    ["Stripe key", setup.stripeKey === "live" ? "Live: real cards" : setup.stripeKey === "test" ? "Test: made-up cards only" : "Not set", setup.stripeKey !== null],
    ["Messages from Stripe", setup.webhook ? "Set" : "Not set", setup.webhook],
    ["Database key", setup.database ? "Set" : "Not set", setup.database],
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
          <div className="flex min-h-14 items-center justify-between gap-3 px-4 py-2">
            <dt>Accounts paying now</dt>
            <dd>{paying.error ? "Could not be loaded" : (paying.count ?? 0)}</dd>
          </div>
        </dl>
      </section>
    </>
  );
}
