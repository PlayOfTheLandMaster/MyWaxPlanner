import Link from "next/link";
import { countLine, isFull, type LimitKind } from "@/lib/plans/limits";
import { loadMyPlan } from "@/lib/plans/load";

const FULL: Record<LimitKind, string> = {
  skis: "Your free trial is full of skis. To add a pair, delete one first.",
  waxes: "Your free trial is full of waxes. To add one, remove one first. Cleaners and tools do not count.",
  skiers: "Your free trial is full of skiers. To add one, remove one first.",
};

const planLink = "inline-flex min-h-11 items-center self-start text-sm font-semibold text-link";

/**
 * How much of the free trial is used, above an Add form. Nothing for an account
 * with no limits, and nothing once read only: the bar on every screen says it.
 */
export async function PlanNote({ kind }: { kind: LimitKind }) {
  const plan = await loadMyPlan();
  if (!plan || plan.readOnly) return null;
  const full = isFull(plan, kind);
  return (
    <div role={full ? "status" : undefined} className={`flex flex-col rounded-xl border bg-surface px-4 pt-3 ${full ? "border-accent" : "border-line"}`}>
      <p className={full ? "font-semibold" : "text-sm"}>{full ? FULL[kind] : `Free trial · ${countLine(plan, kind)}`}</p>
      <Link href="/account/plan" className={planLink}>
        Your plan
      </Link>
    </div>
  );
}

/** On every screen once the trial is over: what still works, and what does not. */
export async function ReadOnlyBar() {
  const plan = await loadMyPlan();
  if (!plan?.readOnly) return null;
  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-6">
      <div role="status" className="flex flex-col rounded-xl border border-accent bg-surface px-4 pt-3">
        <p className="font-semibold">Your free trial has ended</p>
        <p className="text-sm">You can still see everything, finish and rate a session under way, and download your History. Nothing new can be added.</p>
        <Link href="/account/plan" className={planLink}>
          Your plan
        </Link>
      </div>
    </div>
  );
}
