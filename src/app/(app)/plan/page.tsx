import { BackLink } from "@/components/nav-trail";
import { EmptyState } from "@/components/empty-state";
import { Suspense } from "react";
import type { Metadata } from "next";
import { ContinueList } from "@/components/session/continue-list";
import { pageMain } from "@/components/ui";
import { loadShop } from "@/lib/shop/load";

export const metadata: Metadata = { title: "My Sessions · My Wax Planner" };

/**
 * The Sessions tab: sessions under way, to open, wax, ski and rate. Every wax
 * session starts on Today (the owner's call: an expert on the Session tab was
 * once offered a guided session), so nothing here starts one.
 */
export default function SessionsPage({ searchParams }: PageProps<"/plan">) {
  return (
    <main className={pageMain}>
      {/* A tab, but still reached from somewhere: back to the page you came from, else Today. */}
      <BackLink fallback="/" fallbackLabel="Today" className="-mb-3 inline-flex min-h-11 items-center self-start text-sm text-link underline" />
      <h1 className="text-2xl font-bold">My Sessions</h1>
      <Suspense fallback={null}>
        <Copied searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Under />
      </Suspense>
    </main>
  );
}

async function Under() {
  const shop = await loadShop();
  return (
    <ContinueList
      empty={
        shop ? (
          <EmptyState href="/history/new?record=1" label="Record a wax job">
            Every wax job is finished. One saved for later waits here; finished ones are in History, and under Customers.
          </EmptyState>
        ) : (
          <EmptyState href="/" label="Start on Today">
            No sessions under way. A wax session starts on Today and waits here until it is rated.
          </EmptyState>
        )
      }
    />
  );
}

/** After "Copy to other skis", or Record a wax job's Save: what was made, listed just below. */
async function Copied({ searchParams }: { searchParams: PageProps<"/plan">["searchParams"] }) {
  const q = await searchParams;
  if (q.saved === "later") {
    return (
      <p role="status" className="rounded-lg border border-accent bg-tile p-3 text-sm">
        <strong>Wax job saved.</strong> It’s under Waxed, not skied on yet. On the day you ski it, open it and tap Skied today.
      </p>
    );
  }
  if (q.saved === "unfinished") {
    return (
      <p role="status" className="rounded-lg border border-accent bg-tile p-3 text-sm">
        <strong>Saved for later.</strong> Tap it below to finish it.
      </p>
    );
  }
  if (q.saved === "recorded") {
    return (
      <p role="status" className="rounded-lg border border-accent bg-tile p-3 text-sm">
        <strong>Wax job saved.</strong> It&apos;s under Current sessions: tap it and mark it Done Skiing after skiing, then rate it.
      </p>
    );
  }
  const n = Number(q.copied);
  if (!Number.isInteger(n) || n < 1) return null;
  return (
    <p role="status" className="rounded-lg border border-accent bg-tile p-3 text-sm">
      Copied to {n} {n === 1 ? "pair" : "pairs"}. Each is under Current sessions, to ski and rate on its own.
    </p>
  );
}
