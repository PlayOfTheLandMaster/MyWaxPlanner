import { BackLink } from "@/components/nav-trail";
import { Suspense } from "react";
import { loadSkierContext } from "@/lib/skiers/current";
import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { activeCount, parseFilters, toQuery } from "@/lib/history/filters";
import { historyQuery } from "@/lib/history/query";
import { ExportLink } from "@/components/history/export-link";
import { HistoryFilters } from "@/components/history/history-filters";
import { HistoryChart } from "@/components/history/history-chart";
import { historyRow, initialSort, type HistoryRow } from "@/lib/history/chart";
import { skiersInOrganizations } from "@/lib/organizations/load";
import { sessionsWaxedBy } from "@/lib/history/waxed-by";
import { loadAnswers } from "@/lib/feedback/load-answers";

export const metadata: Metadata = { title: "History · My Wax Planner" };

export default function HistoryPage({ searchParams }: PageProps<"/history">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-4 py-6">
      {/* A tab, but still reached from somewhere: back to the page you came from, else Today. */}
      <BackLink fallback="/" fallbackLabel="Today" className="-mb-3 inline-flex min-h-11 items-center self-start text-sm text-link underline" />
      <h1 className="text-2xl font-bold">History</h1>
      {/* Looking back only: a new session starts on the Session tab (Plan a wax session, or Record a wax job). */}
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <History searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function History({ searchParams }: { searchParams: PageProps<"/history">["searchParams"] }) {
  const f = parseFilters(await searchParams);
  const supabase = await createClient();
  const now = new Date();
  // No skier in the address means Everyone (the owner's call; it was the
  // skier picked on Today).
  const who = await loadSkierContext();
  const skier = f.skier ?? (who.skiers.length > 0 ? "all" : undefined);
  const [orgSkiers, waxedSessions] = await Promise.all([skiersInOrganizations(supabase, f.org), sessionsWaxedBy(supabase, f.waxer)]);

  const query = historyQuery(
    supabase,
    "id, occurred_at, status, technique, mode, skier_name, ski_name, venue_name, event_name, glide_rating, grip_rating, kick_feel, durability_rating, glide_track, grip_track, snow_temp_c, air_temp_c, snow_type, snow_humidity_band, waxes, fluoro_free, carry_day, strava_url, pace_s_per_km",
    f,
    skier,
    now,
    who.seasonStart,
    orgSkiers,
    waxedSessions,
  ).limit(300);

  const [list, answers] = await Promise.all([query, loadAnswers(supabase)]);
  if (list.error) {
    return (
      <p role="alert" className="text-sm text-danger">
        Could not read your history: {list.error.message}
      </p>
    );
  }
  const rows = (list.data ?? []) as unknown as HistoryRow[];
  const n = activeCount(f);
  const chartRows = rows.map((r) => historyRow({ ...r, answer: answers.get(r.id) ?? null }, who.me));

  return (
    <div className="flex flex-col gap-4">
      <HistoryFilters f={f} skier={skier} who={who} now={now} path="/history" />

      {rows.length === 0 ? (
        <p className="rounded-xl border border-line bg-surface p-4 text-muted">
          {n > 0 || f.period !== "all"
            ? "No sessions match. Try fewer filters or a longer period."
            : "No sessions yet. Log each time you wax and ski; after a few, the filters turn this into your own wax chart."}
        </p>
      ) : (
        // Wider than the page's column, centred on the screen, as the Skis chart is: many columns need the room.
        <div className="relative left-1/2 w-[min(72rem,calc(100vw-2rem))] -translate-x-1/2">
          <HistoryChart rows={chartRows} initialSort={initialSort(f.sort)} />
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Link href={`/history/compare${toQuery(f, { skier })}`} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line bg-surface px-4 text-sm font-medium active:bg-tile">
          Compare sessions
        </Link>
        <Link href="/history/insights" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line bg-surface px-4 text-sm font-medium active:bg-tile">
          Insights
        </Link>
        {rows.length > 0 && <ExportLink href={`/history/export${toQuery(f, { skier })}`} />}
      </div>
    </div>
  );
}

