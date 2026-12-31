import { BackLink } from "@/components/nav-trail";
import { EmptyState } from "@/components/empty-state";
import { Suspense } from "react";
import { loadSkierContext, shownIn } from "@/lib/skiers/current";
import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { activeCount, byRated, byShown, parseFilters, toQuery } from "@/lib/history/filters";
import { allRows } from "@/lib/supabase/all-rows";
import { historyQuery } from "@/lib/history/query";
import { ExportLink } from "@/components/history/export-link";
import { HistoryFilters } from "@/components/history/history-filters";
import { HistoryChart } from "@/components/history/history-chart";
import { loadChartPref } from "@/lib/chart/prefs-load";
import { historyRow, initialSort, type HistoryRow } from "@/lib/history/chart";
import { loadMemberships, skiersInOrganizations } from "@/lib/organizations/load";
import { ShopJobs } from "@/components/organizations/shop-jobs";
import { readerTimeZone } from "@/lib/reader-zone";
import { dayIn } from "@/lib/venues/today";
import { sessionsWaxedBy } from "@/lib/history/waxed-by";
import { loadZoneWaxes } from "@/lib/history/zone-waxes";
import { loadAnswers } from "@/lib/feedback/load-answers";
import { btnSecondaryLink, pageMain } from "@/components/ui";
import { loadShop } from "@/lib/shop/load";
import { shopNumbers } from "@/lib/labels/shop-numbers";

export const metadata: Metadata = { title: "History · My Wax Planner" };

/** History lists rated sessions only (the owner's call); say where the rest are (the UX audit, M6). A shop rates nothing: its jobs are here once finished. */
async function Intro() {
  if (await loadShop()) {
    return (
      <p className="-mt-3 text-sm text-muted">
        Finished wax jobs. Ones saved for later are on{" "}
        <Link href="/plan" className="text-link underline">
          Sessions
        </Link>
        .
      </p>
    );
  }
  return (
    <p className="-mt-3 text-sm text-muted">
        Rated sessions. Ones under way or waiting for a rating are on{" "}
        <Link href="/plan" className="text-link underline">
          Sessions
        </Link>
        .
      </p>
  );
}

export default function HistoryPage({ searchParams }: PageProps<"/history">) {
  return (
    <main className={pageMain}>
      {/* A tab, but still reached from somewhere: back to the page you came from, else Today. */}
      <BackLink fallback="/" fallbackLabel="Today" className="-mb-3 inline-flex min-h-11 items-center self-start text-sm text-link underline" />
      <h1 className="text-2xl font-bold">History</h1>
      <Suspense fallback={null}>
        <Intro />
      </Suspense>
      {/* Looking back only: a new session starts on the Session tab (Plan a wax session, or Record a wax job). */}
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <History searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function History({ searchParams }: { searchParams: PageProps<"/history">["searchParams"] }) {
  const q = await searchParams;
  const f = parseFilters(q);
  const supabase = await createClient();
  const now = new Date();
  // No skier in the address means the skier picked on Today (the owner's call,
  // 22 December 2026, reversing the earlier Everyone); the photos still offer
  // Everyone and each skier.
  const [who, shop] = await Promise.all([loadSkierContext(), loadShop()]);
  const skier = f.skier ?? (who.listKey);
  const [orgSkiers, waxedSessions] = await Promise.all([skiersInOrganizations(supabase, f.org), sessionsWaxedBy(supabase, f.waxer)]);

  // Every one that matches: it stopped at the newest 300 and did not say so.
  const query = allRows((from, to) => historyQuery(
    supabase,
    "id, skier_id, occurred_at, status, technique, mode, skier_name, ski_name, venue_name, event_name, glide_rating, grip_rating, kick_feel, durability_rating, glide_track, grip_track, snow_temp_c, air_temp_c, snow_type, snow_humidity_band, fluoro_free, carry_day, strava_url, pace_s_per_km",
    f,
    skier,
    now,
    who.seasonStart,
    orgSkiers,
    waxedSessions,
    shop !== null,
  ).range(from, to));

  const [list, waxes, answers] = await Promise.all([query, loadZoneWaxes(supabase), loadAnswers(supabase, f.rated.length > 0 || (shop !== null && (f.place.length > 0 || f.tmin !== undefined || f.tmax !== undefined)))]);
  if (list.error) {
    return (
      <p role="alert" className="text-sm text-danger">
        Could not read your history: {list.error.message}
      </p>
    );
  }
  const rated = byRated((list.data ?? []) as unknown as (HistoryRow & { skier_id: string | null })[], f.rated, answers);
  const rows = shop ? byShown(rated, f, answers) : rated;
  const n = activeCount(f);
  const numbers = shop?.org ? await shopNumbers(supabase, shop.org.id, rows) : null;
  const chartRows = rows.map((r) => historyRow({ ...r, skier_name: shownIn(who, r.skier_id, r.skier_name), ...numbers?.(r), waxes: waxes.get(r.id), answer: answers.get(r.id) ?? null }, who.me));

  return (
    <div className="flex flex-col gap-4">
      {shop?.org && <PastJobs orgId={shop.org.id} find={typeof q.find === "string" ? q.find.trim().slice(0, 60) : ""} who={who} />}
      <HistoryFilters f={f} skier={skier} who={who} now={now} path="/history" shop={shop !== null} answers={answers} />

      {/* Above the table: below it, they were under every row of a long history. */}
      <div className="flex flex-wrap gap-2">
        <Link href={`/history/compare${toQuery(f, { skier })}`} className={btnSecondaryLink}>
          Compare sessions
        </Link>
        <Link href="/history/insights" className={btnSecondaryLink}>
          Insights
        </Link>
        {/* A shop has its own Excel file above, with its numbers in it. */}
        {rows.length > 0 && !shop && <ExportLink href={`/history/export${toQuery(f, { skier })}`} />}
      </div>

      {rows.length === 0 ? (
        n > 0 || f.period !== "all" ? (
          <p className="rounded-xl border border-line bg-surface p-4 text-muted">No sessions match. Try fewer filters or a longer period.</p>
        ) : (
          shop ? (
            <EmptyState href="/history/new?record=1" label="Record a wax job">
              No finished wax jobs yet. Each one lands here once you tap Finish.
            </EmptyState>
          ) : (
          <EmptyState href="/" label="Start on Today">
            No rated sessions yet. Each wax job lands here once it is rated; after a few, the filters turn this into your own wax chart.
          </EmptyState>
          )
        )
      ) : (
        // Wider than the page's column, centred on the screen, as the Skis chart is: many columns need the room.
        <div className="relative left-1/2 w-[min(72rem,calc(100vw-2rem))] lg:w-[min(72rem,calc(100vw-16rem))] -translate-x-1/2">
          <HistoryChart rows={chartRows} initialSort={initialSort(f.sort)} accountPref={await loadChartPref(shop ? "wax.shopHistoryChart" : "wax.historyChart")} forShop={shop !== null} />
        </div>
      )}
    </div>
  );
}


/** A shop's own search and spreadsheet, above its finished jobs. */
async function PastJobs({ orgId, find, who }: { orgId: string; find: string; who: Awaited<ReturnType<typeof loadSkierContext>> }) {
  const supabase = await createClient();
  const [members, tz] = await Promise.all([loadMemberships(supabase, orgId), readerTimeZone()]);
  return (
    <ShopJobs
      supabase={supabase}
      organizationId={orgId}
      members={members}
      names={new Map(who.skiers.map((k) => [k.id, k.name]))}
      me={who.me}
      find={find}
      today={dayIn(new Date(), tz)}
      timeZone={tz}
      onHistory
    />
  );
}
