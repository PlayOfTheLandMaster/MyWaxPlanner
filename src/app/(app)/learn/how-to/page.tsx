import type { Metadata } from "next";
import { Suspense } from "react";
import { BackLink } from "@/components/nav-trail";
import { GUIDE } from "@/lib/learn/how-to";
import { shopGuide } from "@/lib/learn/shop-how-to";
import { loadShop } from "@/lib/shop/load";
import { pageMain } from "@/components/ui";

export const metadata: Metadata = { title: "How to use · My Wax Planner" };

// The brief guide, one fold per part of the app. A shop has its own.
export default function HowToPage() {
  return (
    <main className={pageMain}>
      <BackLink fallback="/learn" fallbackLabel="Learn" className="-mb-2 inline-flex min-h-11 items-center self-start text-sm text-link underline" />
      <div>
        <h1 className="text-2xl font-bold">How to use My Wax Planner</h1>
        <p className="text-sm text-muted">The short version. Tap a part to open it.</p>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Guide />
      </Suspense>
    </main>
  );
}

async function Guide() {
  const shop = await loadShop();
  return (shop ? shopGuide(shop.labels) : GUIDE).map((s, i) => (
    <details key={s.id} id={s.id} open={i === 0} className="rounded-xl border border-line bg-surface">
      <summary className="flex min-h-11 cursor-pointer items-center px-4 font-semibold">{s.title}</summary>
      <div className="flex flex-col gap-2 px-4 pb-4">
        {s.intro && <p className="text-sm text-muted">{s.intro}</p>}
        <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm">
          {s.steps.map((step) => (
            <li key={step}>{step.split("**").map((part, n) => (n % 2 ? <strong key={n}>{part}</strong> : part))}</li>
          ))}
        </ol>
      </div>
    </details>
  ));
}
