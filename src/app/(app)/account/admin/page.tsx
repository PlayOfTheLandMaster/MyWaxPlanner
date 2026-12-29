import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { panel } from "@/components/fold";
import { Row } from "@/components/row";
import { pageMain } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/learn/load";
import { scanAvailable } from "@/lib/wax-scan/available";
import { loadUsage } from "@/lib/admin/load";
import { loadSources, readerDate } from "@/lib/sources/load";
import { dueCount } from "@/lib/sources/sources";
import { loadPaymentMode } from "@/lib/payments/load";
import { Invitations } from "./invitations";

export const metadata: Metadata = { title: "Admin · My Wax Planner" };

/**
 * Everything only the admin can do, in one place, opened from Account (the
 * owner's request, 22 December 2026). It links to the screens each thing is
 * done on; the database's rules, not this page, are what refuse anyone else.
 */
export default function AdminPage() {
  return (
    <main className={pageMain}>
      <div>
        <BackLink fallback="/account" />
        <h1 className="text-2xl font-bold">Admin</h1>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Admin />
      </Suspense>
    </main>
  );
}

async function Admin() {
  const supabase = await createClient();
  if (!(await isAdmin(supabase))) notFound();
  const [usage, feedback, scan, sources, today, payments] = await Promise.all([
    loadUsage(supabase),
    supabase.from("app_feedback").select("id", { count: "exact", head: true }),
    scanAvailable(supabase),
    // A side part of this page: a failed read says so on its row, below.
    loadSources(supabase).catch(() => null),
    readerDate(),
    loadPaymentMode(supabase),
  ]);
  const n = feedback.count ?? 0;
  const due = dueCount(sources ?? [], today);
  return (
    <>
      <section aria-labelledby="usage" className="flex flex-col gap-2">
        <h2 id="usage" className="text-xl font-semibold">
          Sign-ups and use
        </h2>
        <div className={panel}>
          {usage ? (
            <>
              <Figures
                items={[
                  [usage.totals.accounts, "Accounts"],
                  [usage.totals.joined30, "Joined in the last 30 days"],
                  [usage.totals.used7, "Used in the last 7 days"],
                ]}
              />
              <Figures
                items={[
                  [usage.totals.skis, "Pairs of skis"],
                  [usage.totals.waxes, "Waxes in boxes"],
                  [usage.totals.waxJobs, "Wax jobs"],
                  [usage.totals.skiers, "Skiers added"],
                  [usage.totals.organizations, "Organizations"],
                ]}
              />
              <Row href="/account/admin/usage" title="Each account" detail="Joined, last used, and their counts" />
            </>
          ) : (
            <p role="alert" className="px-4 py-3 text-sm text-danger">
              The counts could not be loaded. Reload the page to try again.
            </p>
          )}
        </div>
      </section>

      <section aria-labelledby="payments" className="flex flex-col gap-2">
        <h2 id="payments" className="text-xl font-semibold">
          Payments
        </h2>
        <div className={panel}>
          <Row
            href="/account/admin/payments"
            title="Paid plans"
            detail={payments === "on" ? "On for everyone" : payments === "admin" ? "On for you only" : "Off"}
          />
        </div>
      </section>

      <section aria-labelledby="people" className="flex flex-col gap-2">
        <h2 id="people" className="text-xl font-semibold">
          People
        </h2>
        <div className={panel}>
          <Row
            href="/account/admin/feedback"
            title="Feedback"
            detail={feedback.error ? "The number could not be loaded" : n === 0 ? "None yet" : `${n} ${n === 1 ? "message" : "messages"}`}
          />
        </div>
        <Invitations />
      </section>

      <section aria-labelledby="waxes" className="flex flex-col gap-2">
        <h2 id="waxes" className="text-xl font-semibold">
          Shared waxes
        </h2>
        <div className={panel}>
          <Row href="/account/waxes" title="Wax details" detail="Iron, snow types, humidity and fluoro" />
          {scan && <Row href="/wax-box/scan" title="Scan a group of waxes" detail="On trial" />}
        </div>
      </section>

      <section aria-labelledby="sources" className="flex flex-col gap-2">
        <h2 id="sources" className="text-xl font-semibold">
          Sources
        </h2>
        <div className={panel}>
          <Row
            href="/account/admin/sources"
            title="Where the shared data comes from"
            detail={!sources ? "The list could not be loaded" : due === 0 ? "All up to date" : `${due} due for a check`}
          />
        </div>
      </section>

      <section aria-labelledby="learn" className="flex flex-col gap-2">
        <h2 id="learn" className="text-xl font-semibold">
          Learn
        </h2>
        <div className={panel}>
          <Row href="/learn/add" title="Add a video" />
          <Row href="/learn?tab=videos" title="Videos" detail="Open one to edit or delete it" />
          <Row href="/learn" title="Notes" detail="Open one of yours to publish it" />
        </div>
      </section>

      <section aria-labelledby="places" className="flex flex-col gap-2">
        <h2 id="places" className="text-xl font-semibold">
          Places
        </h2>
        <div className={panel}>
          <Row href="/venues" title="Venues" detail="The ones you add are shared with everyone" />
        </div>
      </section>
    </>
  );
}

/** A row of numbers, each with its words under it. */
function Figures({ items }: { items: [number, string][] }) {
  return (
    <dl className="grid grid-cols-3 gap-x-3 gap-y-4 px-4 py-3">
      {items.map(([n, label]) => (
        <div key={label} className="flex flex-col-reverse justify-end">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="font-display text-3xl font-semibold">{n}</dd>
        </div>
      ))}
    </dl>
  );
}
