import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { LocalTime } from "@/components/local-time";
import { panel } from "@/components/fold";
import { pageMain } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/learn/load";
import { displayName } from "@/lib/profile/name";
import { loadPlans, loadUsage } from "@/lib/admin/load";
import { byLastUsed, describeUsage } from "@/lib/admin/usage";
import { planLabel } from "@/lib/plans/plan";
import { FreeBox } from "./free-box";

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
  const [usage, plans] = await Promise.all([loadUsage(supabase), loadPlans(supabase)]);
  if (!usage) throw new Error("The accounts could not be loaded.");
  return (
    <>
      <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">
        Most recently used first. You see how many of each thing an account has, not what they are. Tick Free account for
        anyone who should never have to pay; nothing is limited or charged yet.
      </p>
      <ul className={panel}>
        {byLastUsed(usage.rows).map((r) => (
          <li key={r.user_id} className="flex flex-col px-4 py-3">
            {r.first_name && <span className="font-semibold">{displayName(r.first_name, r.last_initial)}</span>}
            <span className={r.first_name ? "text-sm break-all text-muted" : "font-semibold break-all"}>{r.email ?? "No email"}</span>
            <span className="pt-1">{describeUsage(r)}</span>
            <span className="text-sm text-muted">
              Joined <LocalTime iso={r.joined_at} format="date" />
            </span>
            <span className="text-sm text-muted">{r.last_used ? <>Last used <LocalTime iso={r.last_used} format="date" /></> : "Never signed in"}</span>
            <span className="text-sm text-muted">Plan: {planLabel(plans.get(r.user_id))}</span>
            <FreeBox userId={r.user_id} free={plans.get(r.user_id)?.free ?? false} who={r.email ?? "no email"} />
          </li>
        ))}
      </ul>
    </>
  );
}
