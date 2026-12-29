import { Suspense } from "react";
import Link from "next/link";
import { BackLink } from "@/components/nav-trail";
import type { Metadata } from "next";
import { SetupNext } from "@/components/setup-next";
import { createClient } from "@/lib/supabase/server";
import { countSessionsAt, loadHomeVenueId, loadVenues } from "@/lib/venues/load";
import { loadChartPref } from "@/lib/chart/prefs-load";
import { VenuesChart } from "./venues-chart";
import { isAdmin } from "@/lib/learn/load";
import { btnLink, pageMain } from "@/components/ui";

export const metadata: Metadata = { title: "Venues · My Wax Planner" };

export default function VenuesPage({ searchParams }: PageProps<"/venues">) {
  return (
    <main className={pageMain}>
      <div>
        <BackLink fallback="/" />
        <h1 className="text-2xl font-bold">Venues</h1>
        <p className="text-sm text-muted">Forecasts are always for the venue you pick, at its trail height — never for where your phone is.</p>
      </div>
      <SetupNext step="venue" searchParams={searchParams} />
      <Link href="/venues/new" className={btnLink}>
        Add a venue
      </Link>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <NotDeleted searchParams={searchParams} />
        <List />
      </Suspense>
    </main>
  );
}

async function NotDeleted({ searchParams }: { searchParams: PageProps<"/venues">["searchParams"] }) {
  if (!(await searchParams).notdeleted) return null;
  return (
    <p role="alert" className="rounded-lg border border-line bg-surface p-3 text-sm text-danger">
      That venue could not be deleted. Reload the page and try again; if it is still there, tell the admin.
    </p>
  );
}

async function List() {
  const supabase = await createClient();
  const [all, home, admin, pref] = await Promise.all([
    loadVenues(supabase, { includeHidden: true }),
    loadHomeVenueId(supabase),
    isAdmin(supabase),
    loadChartPref("wax.venuesChart"),
  ]);
  const sessions = await countSessionsAt(supabase, all.map((v) => v.id));
  const hidden = all.filter((v) => v.hidden).length;

  return (
    <>
      {/* With none of your own and none shared (or all hidden), the page was
          just the Add button (the workflow review). */}
      {hidden === all.length && (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">
          No venues yet. A venue is where you ski: the app uses its position and height for the forecast that its suggestions are
          based on. Tap Add a venue above{hidden > 0 ? ", or tick Hidden in the filter to bring one back" : ""}.
        </p>
      )}
      {all.length > 0 && (
        // Out of the page's column to the screen's width, as History's chart is.
        <div className="relative left-1/2 w-[min(72rem,calc(100vw-2rem))] lg:w-[min(72rem,calc(100vw-16rem))] -translate-x-1/2">
          <VenuesChart
            venues={all.map((v) => ({ ...v, home: v.id === home, sessions: sessions.get(v.id) ?? 0 }))}
            admin={admin}
            accountPref={pref}
          />
        </div>
      )}
    </>
  );
}
