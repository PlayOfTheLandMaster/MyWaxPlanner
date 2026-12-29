import { Suspense } from "react";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { PaidPlans } from "@/components/payments/paid-plans";
import { panel } from "@/components/fold";
import { pageMain } from "@/components/ui";
import { countsFor, endedName, planName } from "@/lib/plans/limits";
import { loadMyPayments } from "@/lib/payments/load";
import { loadMyPlan } from "@/lib/plans/load";
import { readerTimeZone } from "@/lib/reader-zone";

export const metadata: Metadata = { title: "Your plan · My Wax Planner" };

/** The plan being paid for or the plans for sale (components/payments), and the free trial: what is used, when it ends and what happens then. Opened from Account. */
export default function PlanPage({ searchParams }: PageProps<"/account/plan">) {
  return (
    <main className={pageMain}>
      <div>
        <BackLink fallback="/account" />
        <h1 className="text-2xl font-bold">Your plan</h1>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Plan searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Plan({ searchParams }: { searchParams: PageProps<"/account/plan">["searchParams"] }) {
  const [plan, tz, q, pay] = await Promise.all([loadMyPlan(), readerTimeZone(), searchParams, loadMyPayments()]);
  const paid = typeof q.paid === "string" ? q.paid : undefined;
  if (!plan) {
    return (
      <>
        {!pay?.subscription && <p className="rounded-2xl border border-line bg-surface p-4">Your account has no limits.</p>}
        <PaidPlans paid={paid} />
      </>
    );
  }
  const trial = plan.plan === "trial";
  const endsAt = plan.readOnly && plan.lapsed ? plan.lapsed.at : plan.endsAt;
  const ends = endsAt && new Intl.DateTimeFormat("en-CA", { dateStyle: "long", timeZone: tz }).format(new Date(endsAt));
  const ended = endedName(plan);
  return (
    <>
      {q.refused === "1" && (
        <p role="alert" className="rounded-xl border border-accent bg-surface p-4 font-semibold">
          {plan.readOnly
            ? `That was not saved: your ${endedName(plan)} has ended.`
            : `That was not saved: it would go past what your ${planName(plan)} holds.`}
        </p>
      )}
      {!trial && <PaidPlans paid={paid} />}
      <section aria-labelledby="trial" className="flex flex-col gap-2">
        <h2 id="trial" className="text-xl font-semibold">
          {!trial ? "What it holds" : plan.readOnly && plan.lapsed ? `Your ${ended}` : plan.team ? "Free trial for a team, club or shop" : "Free trial"}
        </h2>
        <dl className={panel}>
          {(plan.readOnly && plan.lapsed ? [] : [...countsFor(plan, "skis"), ...countsFor(plan, "waxes"), ...countsFor(plan, "skiers")]).map((c) => (
            <div key={c.label} className="flex min-h-14 items-center justify-between gap-3 px-4 py-2">
              <dt>{c.label}</dt>
              <dd className={c.used >= c.max ? "font-semibold" : ""}>
                {c.used} of {c.max}
              </dd>
            </div>
          ))}
          <div className="flex min-h-14 items-center justify-between gap-3 px-4 py-2">
            <dt>{trial ? "Wax jobs" : "Skis, waxes and wax jobs"}</dt>
            <dd>{plan.readOnly ? "No new ones" : "No limit"}</dd>
          </div>
          {ends && (
            <div className="flex min-h-14 items-center justify-between gap-3 px-4 py-2">
              <dt>{plan.readOnly ? "Ended" : "Ends"}</dt>
              <dd className="font-semibold">{ends}</dd>
            </div>
          )}
        </dl>
      </section>
      {trial && <PaidPlans paid={paid} />}
      <section aria-labelledby="next" className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-4 text-sm">
        <h2 id="next" className="text-lg font-semibold">
          {plan.readOnly ? "What you can still do" : "Good to know"}
        </h2>
        {plan.readOnly ? (
          <p>See everything you have, finish and rate a session under way, and download your History. Nothing new can be added.</p>
        ) : !trial ? (
          <p>Staff are not counted. If the plan ends you can still see everything, and finish and rate a session under way, but not add anything new.</p>
        ) : (
          <>
            <p>Cleaners and tools are not counted. A wax marked empty is, until you remove it from your wax box.</p>
            <p>When the trial ends you can still see everything, and finish and rate a session under way, but not add anything new.</p>
          </>
        )}
        {trial && !plan.lapsed && !pay?.offered && !pay?.subscription && <p>Paid plans, with more room, are coming.</p>}
      </section>
    </>
  );
}
