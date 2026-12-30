import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { loadSession, type Session } from "@/lib/history/load";
import { loadSkierContext } from "@/lib/skiers/current";
import { MAX_COMPARE, compareSections, parseCompareIds } from "@/lib/history/compare";
import { TECHNIQUE_LABELS } from "@/lib/skis/input";
import { LocalTime } from "@/components/local-time";
import { BackLink } from "@/components/nav-trail";
import { CompareTable } from "@/components/history/compare-table";
import { HistoryFilters } from "@/components/history/history-filters";
import { parseFilters, toQuery, type Filters } from "@/lib/history/filters";
import { historyQuery } from "@/lib/history/query";
import { skiersInOrganizations } from "@/lib/organizations/load";
import { sessionsWaxedBy } from "@/lib/history/waxed-by";
import type { SkierContext } from "@/lib/skiers/current";
import { loadSay, loadShop } from "@/lib/shop/load";
import { CustomerSearch } from "@/components/shop/customer-box";
import { loadCustomers } from "@/lib/shop/customers";
import { shopNumbers } from "@/lib/labels/shop-numbers";
import { btn } from "@/components/ui";

export const metadata: Metadata = { title: "Compare · My Wax Planner" };

// Two to four sessions side by side. With fewer than two chosen, the page is
// the picker: a plain form whose ticks become ?ids=…, so it needs no script.
// The picker narrows sessions with History's own filters (the owner's
// request, 12 December 2026), carried in the same address beside the ids.
export default function ComparePage({ searchParams }: PageProps<"/history/compare">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 py-6">
      <BackLink fallback="/history" fallbackLabel="History" className="inline-flex min-h-11 items-center self-start text-sm text-link underline" />
      <h1 className="text-2xl font-bold">Compare sessions</h1>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Compare searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Compare({ searchParams }: { searchParams: PageProps<"/history/compare">["searchParams"] }) {
  const p = await searchParams;
  const { ids, tooMany } = parseCompareIds(p.ids);
  const f = parseFilters(p);
  const supabase = await createClient();
  const who = await loadSkierContext();

  if (ids.length < 2 || p.pick === "1") return <Picker chosen={ids} f={f} who={who} />;

  const loaded = await Promise.all(ids.map((id) => loadSession(supabase, id)));
  const sessions = loaded.filter((s): s is Session => s !== null);
  if (sessions.length < 2) return <Picker chosen={sessions.map((s) => s.id)} f={f} who={who} note="Some of those sessions are no longer in your history." />;

  // Dates are drawn by LocalTime in the reader's zone, so the table carries the raw moment.
  const [shop, say] = await Promise.all([loadShop(), loadSay()]);
  const numbers = shop?.org ? await shopNumbers(supabase, shop.org.id, sessions) : null;
  const sections = compareSections(sessions, who.me, numbers ? sessions.map((s) => numbers(s).customer_id) : undefined).map((sec) => ({
    ...sec,
    rows: sec.rows.map((r) => ({ ...r, label: say(r.label) })),
  }));
  // Back to the picker with the same ticks and the same filters.
  const filters = toQuery(f);
  const pickAgain = `/history/compare${filters}${filters ? "&" : "?"}${sessions.map((s) => `ids=${s.id}`).join("&")}&pick=1`;

  return (
    <div className="flex flex-col gap-4">
      {tooMany && <p className="text-sm text-muted">Up to {MAX_COMPARE} sessions fit side by side; these are the first {MAX_COMPARE}.</p>}
      <p className="flex flex-wrap items-center gap-x-4 text-sm">
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="inline-block h-3 w-4 rounded-sm bg-tile shadow-[inset_4px_0_0_var(--accent)]" /> Rows where the sessions differ
        </span>
        <Link href={pickAgain} className="inline-flex min-h-11 items-center text-link underline">
          Change sessions
        </Link>
      </p>

      <CompareTable sessions={sessions} sections={sections} />
    </div>
  );
}

const PICKER_COLUMNS = "id, occurred_at, status, technique, venue_name, event_name, snow_temp_c, glide_rating, grip_rating";
type PickRow = {
  id: string;
  occurred_at: string;
  status: string;
  technique: string;
  venue_name: string | null;
  event_name: string | null;
  snow_temp_c: number | null;
  glide_rating: number | null;
  grip_rating: number | null;
};

/**
 * Tick two to four sessions, from the sessions History's filters leave: the
 * same question as History's chart (`historyQuery`), so rated sessions only,
 * Everyone unless a skier is picked, newest first or the filter's sort.
 * Sessions ticked earlier that the filters now hide are listed first, so a
 * tick is never lost to a filter.
 */
async function Picker({ chosen, f, who, note }: { chosen: string[]; f: Filters; who: SkierContext; note?: string }) {
  const supabase = await createClient();
  const now = new Date();
  // As on History: Today's skier unless the address names another, or Everyone.
  const skier = f.skier ?? (who.listKey);
  const shop = await loadShop();
  const [orgSkiers, waxedSessions] = await Promise.all([skiersInOrganizations(supabase, f.org), sessionsWaxedBy(supabase, f.waxer)]);
  const { data, error } = await historyQuery(supabase, PICKER_COLUMNS, f, skier, now, who.seasonStart, orgSkiers, waxedSessions).limit(300);
  if (error) return <p role="alert" className="text-sm text-danger">Could not read your history: {error.message}</p>;
  const rows = (data ?? []) as unknown as PickRow[];
  const shown = new Set(rows.map((r) => r.id));
  const hiddenIds = chosen.filter((id) => !shown.has(id));
  const { data: hiddenData } = hiddenIds.length
    ? await supabase.from("wax_session_list").select(PICKER_COLUMNS).in("id", hiddenIds)
    : { data: [] };
  const hidden = (hiddenData ?? []) as unknown as PickRow[];
  // The filters ride along with the ticks, so Change sessions comes back to the same list.
  const filterFields = [...new URLSearchParams(toQuery(f).slice(1))];
  const keep: [string, string][] = [["pick", "1"], ...chosen.map((id): [string, string] => ["ids", id])];

  return (
    <div className="flex flex-col gap-4">
      {shop?.org && (
        <CustomerSearch
          customers={await loadCustomers(supabase, shop.org.id)}
          to={`/history/compare${toQuery(f, { skier: "CUSTOMER" })}&${new URLSearchParams(keep)}`}
        />
      )}
      <HistoryFilters f={f} skier={skier} who={who} now={now} path="/history/compare" keep={keep} photos={!shop} />
      {note && <p className="text-sm text-muted">{note}</p>}
      {rows.length + hidden.length < 2 ? (
        <p className="rounded-xl border border-line bg-surface p-4 text-muted">
          {rows.length === 0 && hidden.length === 0 && chosen.length === 0
            ? "No sessions match. Try fewer filters or a longer period."
            : "Compare needs at least two sessions. Try fewer filters or a longer period."}
        </p>
      ) : (
        <form action="/history/compare" className="flex flex-col gap-3">
          {filterFields.map(([k, v], i) => (
            <input key={`${k}-${i}`} type="hidden" name={k} value={v} />
          ))}
          <p className="text-sm text-muted">
            Tick 2 to {MAX_COMPARE} sessions. {rows.length === 300 ? "The newest 300 that match are listed; filter to find older ones." : `${rows.length} ${rows.length === 1 ? "session matches" : "sessions match"}.`}
          </p>
          {hidden.length > 0 && (
            <>
              <h2 className="text-sm font-semibold">Ticked already, not in this list</h2>
              <PickList rows={hidden} chosen={chosen} />
              {rows.length > 0 && <h2 className="text-sm font-semibold">Matching the filters</h2>}
            </>
          )}
          <PickList rows={rows} chosen={chosen} />
          <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] lg:bottom-4 bg-page/90 py-2">
            <button type="submit" className={`${btn} w-full`}>
              Compare
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function PickList({ rows, chosen }: { rows: PickRow[]; chosen: string[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((r) => (
        <li key={r.id}>
          <label className="flex min-h-11 items-start gap-3 rounded-xl border border-line bg-surface p-3 active:bg-tile">
            <input type="checkbox" name="ids" value={r.id} defaultChecked={chosen.includes(r.id)} className="mt-1 size-5 shrink-0" />
            <span className="min-w-0">
              <span className="block text-sm text-muted">
                <LocalTime iso={r.occurred_at} format="date" />
                {r.status === "planned" ? " · Planned" : ""}
              </span>
              <span className="block truncate font-medium">{r.event_name ?? r.venue_name ?? `${TECHNIQUE_LABELS[r.technique as "classic"]} session`}</span>
              <span className="block text-sm text-muted">
                {[
                  TECHNIQUE_LABELS[r.technique as "classic"],
                  r.snow_temp_c !== null ? `Snow ${String(r.snow_temp_c).replace("-", "−")} °C` : null,
                  r.glide_rating ? `Glide ${r.glide_rating}` : null,
                  r.grip_rating ? `Grip ${r.grip_rating}` : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
}
