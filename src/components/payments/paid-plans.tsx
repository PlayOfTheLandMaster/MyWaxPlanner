import { loadMyPayments } from "@/lib/payments/load";
import { readSetup } from "@/lib/payments/mode";
import { PAID_PLANS, priceText, type PaidPlan } from "@/lib/payments/plans";
import { PLAN_LABELS } from "@/lib/plans/plan";
import { readerTimeZone } from "@/lib/reader-zone";
import { ManagePlan, PlanChoices } from "./plan-buttons";

const WHO: Record<PaidPlan, string> = {
  individual: "You and your own skis",
  family: "Up to six people",
  club: "Your club, and your own skis",
  club_large: "Your club, and your own skis",
  shop: "No limit on skiers",
};

/** The part of Your plan about paying: the plan being paid for, or the plans for sale. Nothing while payments are off. */
export async function PaidPlans({ paid }: { paid?: string }) {
  const [mine, tz] = await Promise.all([loadMyPayments(), readerTimeZone()]);
  if (!mine) return null;
  const s = mine.subscription;
  const day = (d: string) => new Intl.DateTimeFormat("en-CA", { dateStyle: "long", timeZone: tz }).format(new Date(d));
  const test = readSetup(process.env).stripeKey === "test";
  return (
    <>
      {paid === "1" && s && (
        <p role="status" className="rounded-xl border border-accent bg-surface p-4 font-semibold">
          Thank you. Your plan has started.
        </p>
      )}
      {paid === "wait" && !s && (
        <p role="status" className="rounded-xl border border-accent bg-surface p-4 font-semibold">
          Waiting to hear from Stripe. If you have paid, your plan shows here in a few minutes. Do not pay again.
        </p>
      )}
      {mine.failed && (
        <p role="alert" className="rounded-xl border border-line bg-surface p-4 font-semibold text-danger">
          Your paid plan could not be loaded. Reload the page to try again.
        </p>
      )}
      {s && (
        <section aria-labelledby="paid" className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
          <div>
            <h2 id="paid" className="text-xl font-semibold">
              {PLAN_LABELS[s.plan]}
            </h2>
            <p>
              {s.state === "renews" && `${priceText(s.plan)} a year. Renews on ${day(s.date)}.`}
              {s.state === "ends" && `Cancelled. Yours until ${day(s.date)}.`}
            </p>
            {s.state === "card" && (
              <p role="alert" className="font-semibold text-danger">
                Your card was refused. Tap Manage my plan to use another. Your plan keeps working while Stripe tries again.
              </p>
            )}
            {!s.live && <p className="text-sm text-muted">A test purchase: no money was taken, and it does not count as a plan.</p>}
          </div>
          <ManagePlan />
          <p className="text-sm text-muted">Change your card or plan, see receipts, or cancel. It opens on Stripe, who take the payments.</p>
        </section>
      )}
      {mine.offered && !s && !mine.failed && (
        <section aria-labelledby="plans" className="flex flex-col gap-2">
          <h2 id="plans" className="text-xl font-semibold">
            Choose a plan
          </h2>
          {test && (
            <p className="rounded-xl border border-accent bg-surface p-3 text-sm font-semibold">
              Stripe is in test mode: use a test card. No money is taken.
            </p>
          )}
          <PlanChoices plans={PAID_PLANS.map((p) => ({ plan: p, name: PLAN_LABELS[p], detail: WHO[p], price: priceText(p) }))} />
          <div className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-4 text-sm">
            <p>Prices are in Canadian dollars. For now, plans are for people in Canada.</p>
            <p>A plan renews by itself each year until you cancel, which you can do here at any time.</p>
            <p>Changed your mind? Ask within 14 days, with Feedback on this page, for a full refund.</p>
            <p>You pay on Stripe’s page. This app never sees your card.</p>
          </div>
        </section>
      )}
    </>
  );
}
