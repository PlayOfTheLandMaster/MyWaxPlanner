import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { pageMain } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/learn/load";
import { loadPlans, loadUsage } from "@/lib/admin/load";
import { loadChartPref } from "@/lib/chart/prefs-load";
import { AccountsChart } from "./accounts-chart";

export const metadata: Metadata = { title: "Accounts · My Wax Planner" };

/** Each account and how much it holds: numbers only, never what is in them. */
export default function UsagePage() {
  return (
    <main className={pageMain}>
      <div>
        <BackLink fallback="/account/admin" />
        <h1 className="text-2xl font-bold">Accounts</h1>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Accounts />
      </Suspense>
    </main>
  );
}

async function Accounts() {
  const supabase = await createClient();
  if (!(await isAdmin(supabase))) notFound();
  const [usage, plans, pref] = await Promise.all([loadUsage(supabase), loadPlans(supabase), loadChartPref("wax.adminAccounts")]);
  if (!usage) throw new Error("The accounts could not be loaded.");
  const accounts = usage.rows.map((r) => {
    const p = plans.get(r.user_id);
    return { ...r, plan: p?.plan ?? "trial", free: p?.free ?? false, shop: p?.shop ?? false, labels: p?.labels ?? false, scan: p?.scan ?? false };
  });
  return (
    <>
      <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">
        How many of each thing an account has, not what they are.
        <br />
        <strong>Free:</strong> never has to pay. Nothing is limited or charged yet.
        <br />
        <strong>Shop:</strong> has customers instead of skiers, and records wax jobs with no weather or planning.
        <br />
        <strong>Ski labels:</strong> a paid extra that puts the shop&apos;s logo and a QR code on every ski it waxes, so each customer can
        scan what went on and find the shop again. Works only with Shop ticked too.
        <br />
        <strong>Label scanning:</strong> scanning one of those labels starts the next wax job with the customer and the skis filled in.
        Not yet tried with a real scanner.
      </p>
      {/* Out of the page's column to the screen's width, as History's chart is. */}
      <div className="relative left-1/2 w-[min(72rem,calc(100vw-2rem))] lg:w-[min(72rem,calc(100vw-16rem))] -translate-x-1/2">
        <AccountsChart accounts={accounts} now={usage.at} accountPref={pref} />
      </div>
    </>
  );
}
