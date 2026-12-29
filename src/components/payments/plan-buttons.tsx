"use client";

import { useEffect, useState } from "react";
import { panel } from "@/components/fold";
import { btn } from "@/components/ui";
import { openPortal, startCheckout, type Next } from "@/lib/payments/actions";

/**
 * Goes to Stripe's site from the page, not by posting a form there, which the
 * security headers refuse (form-action). It stays busy until the browser has
 * left, and is set free if the back arrow brings the page back as it was.
 */
function useStripe() {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const back = (e: PageTransitionEvent) => e.persisted && setBusy(null);
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, []);
  const go = async (what: string, ask: () => Promise<Next>) => {
    setBusy(what);
    setError(null);
    let next: Next;
    try {
      next = await ask();
    } catch {
      next = { error: "That did not go through. Check your connection and try again." };
    }
    if ("url" in next) return window.location.assign(next.url);
    setError(next.error);
    setBusy(null);
  };
  return { busy, error, go };
}

function Problem({ children }: { children: string | null }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-xl border border-line bg-surface p-3 text-sm font-semibold text-danger">
      {children}
    </p>
  );
}

export function PlanChoices({ plans }: { plans: { plan: string; name: string; detail: string; price: string }[] }) {
  const { busy, error, go } = useStripe();
  return (
    <>
      <div className={panel}>
        {plans.map((p) => (
          <button
            key={p.plan}
            type="button"
            disabled={busy !== null}
            aria-busy={busy === p.plan || undefined}
            onClick={() => go(p.plan, () => startCheckout(p.plan))}
            className="flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left active:bg-tile disabled:opacity-60"
          >
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-semibold">{p.name}</span>
              <span className="text-sm text-muted">{busy === p.plan ? "Opening Stripe…" : p.detail}</span>
            </span>
            <span className="shrink-0 text-right">
              <span className="block font-display text-lg font-bold">{p.price}</span>
              <span className="block text-sm text-muted">a year</span>
            </span>
            <span aria-hidden className="text-xl text-muted">
              ›
            </span>
          </button>
        ))}
      </div>
      <Problem>{error}</Problem>
    </>
  );
}

export function ManagePlan() {
  const { busy, error, go } = useStripe();
  return (
    <>
      <button type="button" disabled={busy !== null} onClick={() => go("manage", openPortal)} className={`${btn} w-full`}>
        {busy ? "Opening Stripe…" : "Manage my plan"}
      </button>
      <Problem>{error}</Problem>
    </>
  );
}
