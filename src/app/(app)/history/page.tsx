import { BackLink } from "@/components/nav-trail";
import { Suspense } from "react";
import { SkierAvatar } from "@/components/skier-avatar";
import { loadSkierContext } from "@/lib/skiers/current";
import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { HUMIDITY_LABELS, SNOW_TYPE_LABELS } from "@/lib/catalogue/labels";
import { HUMIDITY_BANDS, SNOW_TYPES } from "@/lib/catalogue/vocab";
import { TECHNIQUES, TECHNIQUE_LABELS } from "@/lib/skis/input";
import {
  activeCount,
  parseFilters,
  recentSeasons,
  seasonLabel,
  toQuery,
  type Filters,
} from "@/lib/history/filters";
import { KICK_FEELS, KICK_FEEL_LABELS, MODES, MODE_LABELS } from "@/lib/history/vocab";
import { historyQuery } from "@/lib/history/query";
import { ExportLink } from "@/components/history/export-link";
import { SimilarOption } from "./similar-option";
import { HistoryChart } from "@/components/history/history-chart";
import { historyRow, initialSort, type HistoryRow } from "@/lib/history/chart";
import { forecastable, loadVenues } from "@/lib/venues/load";
import { loadTodayVenue } from "@/lib/venues/today-load";
import { forecastFor } from "@/lib/weather/window";
import { similarQuery } from "@/lib/history/similar";
import { loadOrganizations, skiersInOrganizations } from "@/lib/organizations/load";
import { sessionsWaxedBy, waxedByNames } from "@/lib/history/waxed-by";
import { loadAnswers } from "@/lib/feedback/load-answers";

export const metadata: Metadata = { title: "History · My Wax Planner" };

const field = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";
const label = "flex flex-col gap-1 text-sm font-medium";
/** A tick box or a choice in the Filter fold: a whole row to tap, 44 px. */
const tick = "flex min-h-11 items-center gap-2 rounded-lg border border-line px-3 text-sm has-[:checked]:border-accent has-[:checked]:bg-tile";
const deg = (n: number) => `${n > 0 ? "+" : ""}${n}`.replace("-", "−") + " °C";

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
    "id, occurred_at, status, technique, mode, skier_name, ski_name, venue_name, event_name, glide_rating, grip_rating, kick_feel, durability_rating, glide_track, grip_track, snow_temp_c, air_temp_c, snow_type, snow_humidity_band, waxes, fluoro_free, carry_day, strava_url",
    f,
    skier,
    now,
    who.seasonStart,
    orgSkiers,
    waxedSessions,
  ).limit(300);

  const [list, skis, venues, brands, orgs, waxers, answers] = await Promise.all([
    query,
    supabase.from("skis").select("id, name").order("name"),
    supabase.from("venues").select("id, name").order("name"),
    supabase.from("wax_session_list").select("brand_names"),
    // A failed read only leaves the Organization group out of the fold.
    loadOrganizations(supabase).catch(() => []),
    // The same for Waxed by.
    waxedByNames(supabase).catch(() => [] as string[]),
    loadAnswers(supabase),
  ]);
  const orgName = new Map(orgs.map((o) => [o.id, o.name]));
  if (list.error) {
    return (
      <p role="alert" className="text-sm text-danger">
        Could not read your history: {list.error.message}
      </p>
    );
  }
  const rows = (list.data ?? []) as unknown as HistoryRow[];
  const brandNames = [...new Set((brands.data ?? []).flatMap((b) => b.brand_names as string[]))].sort();
  const skiName = new Map((skis.data ?? []).map((k) => [k.id as string, k.name as string]));
  const venueName = new Map((venues.data ?? []).map((v) => [v.id as string, v.name as string]));
  const n = activeCount(f);

  // What the list is filtered by, a line per group: ticks in one group read "or".
  type Chip = { field: string; label: string };
  const either = (values: string[], name: (v: string) => string) => values.map(name).join(" or ");
  const chips = (
    [
      f.technique.length > 0 && { field: "Technique", label: either(f.technique, (t) => TECHNIQUE_LABELS[t as "classic"]) },
      f.ski.length > 0 && { field: "Skis", label: either(f.ski, (id) => skiName.get(id) ?? "Skis") },
      f.org.length > 0 && { field: "Organization", label: either(f.org, (id) => orgName.get(id) ?? "Organization") },
      f.waxer.length > 0 && { field: "Waxed by", label: f.waxer.join(" or ") },
      f.venue.length > 0 && { field: "Venue", label: either(f.venue, (id) => venueName.get(id) ?? "Venue") },
      f.mode.length > 0 && { field: "Kind", label: either(f.mode, (m) => MODE_LABELS[m as "race"]) },
      (f.tmin !== undefined || f.tmax !== undefined) && {
        field: "Snow temperature",
        label: `${f.tmax !== undefined ? deg(f.tmax) : "…"} to ${f.tmin !== undefined ? deg(f.tmin) : "…"}`,
      },
      f.snow.length > 0 && { field: "Snow type", label: either(f.snow, (t) => SNOW_TYPE_LABELS[t as "wet"]) },
      f.snowhum.length > 0 && { field: "Snow humidity", label: either(f.snowhum, (h) => HUMIDITY_LABELS[h as "dry"]) },
      f.airhum.length > 0 && { field: "Air humidity", label: either(f.airhum, (h) => HUMIDITY_LABELS[h as "dry"]) },
      f.brand.length > 0 && { field: "Brand", label: either(f.brand, (b) => b) },
      f.product && { field: "Wax", label: "One wax" },
      f.glide.length > 0 && { field: "Glide", label: either(f.glide.map(String), (r) => r) },
      f.grip.length > 0 && { field: "Grip", label: either(f.grip.map(String), (r) => r) },
      f.kick.length > 0 && { field: "Kick", label: either(f.kick, (k) => KICK_FEEL_LABELS[k as "good"]) },
      f.q && { field: "Search", label: `“${f.q}”` },
    ] as (Chip | false | "" | 0 | undefined)[]
  ).filter((c): c is Chip => Boolean(c));

  const periodLabel = (p: string) =>
    p === "season" ? "This season" : p === "30d" ? "Last 30 days" : p === "all" ? "All time" : `Season ${seasonLabel(p, who.seasonStart)}`;

  const summaryRows = [
    ...(chips.some((c) => c.field === "Skis") ? [] : [{ field: "Skis", label: "All pairs" }]),
    ...chips,
  ];

  // The list itself was read; a failed read of a filter's choices would show
  // empty tick lists, so it is said instead.
  const filtersFailed = [skis, venues, brands].some((r) => r.error);
  const chartRows = rows.map((r) => historyRow({ ...r, answer: answers.get(r.id) ?? null }, who.me));

  return (
    <div className="flex flex-col gap-4">
      {filtersFailed && (
        <p role="alert" className="rounded-lg border border-line bg-surface p-3 text-sm text-danger">
          Some filter choices could not be loaded. Your sessions below are all there; reload the page to try the filters again.
        </p>
      )}
      {/* Whose sessions, as on Wax box → Skis (the owner's request): a row of
          photos above the filter, Everyone first. With none picked in the
          address, Everyone (the owner's call). It only chooses what History
          shows; who is being waxed for is still picked on Today. */}
      {who.skiers.length > 0 && (
        <nav aria-label="Whose sessions" className="flex flex-wrap gap-2">
          {[
            { id: "all", name: "Everyone", photo: null as string | null },
            { id: "me", name: who.me, photo: who.mePhoto },
            ...who.skiers.map((k) => ({ id: k.id, name: k.name, photo: k.photo_url ?? null })),
          ].map((o) => (
            <Link
              key={o.id}
              href={`/history${toQuery(f, { skier: o.id })}`}
              aria-current={skier === o.id ? "true" : undefined}
              aria-label={o.name}
              className={`rounded-xl p-1 active:bg-tile ${skier === o.id ? "bg-tile" : ""}`}
            >
              <SkierAvatar name={o.name} photo={o.photo} selected={skier === o.id} group={o.id === "all"} />
            </Link>
          ))}
        </nav>
      )}
      {/* Folded after applying: the chips below show what is active. */}
      <details className="rounded-xl border border-line bg-surface">
        {/* No justify-between: on iPad the fold's triangle is a flex item too,
            and spreading the items pushed "Filter" away from it. */}
        <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-4 font-semibold">
          {/* The period tabs are gone (the owner's call): Period is chosen in the
              fold, and which one is in use is said here, as it limits the chart. */}
          <span>Filter{n > 0 ? ` (${n})` : ""}</span>
          <span className="truncate text-sm font-normal text-muted">· {periodLabel(f.period)}</span>
          {/* On the fold itself, so clearing needs no opening first. */}
          {n > 0 && (
            <Link href={`/history${f.skier ? `?skier=${f.skier}` : ""}`} className="ml-auto inline-flex min-h-11 items-center px-1 text-sm font-normal text-link underline">
              Clear
            </Link>
          )}
        </summary>
        {/* A plain GET form: the filters become the page address, so the back
            button and bookmarks just work. */}
        <form method="get" action="/history" className="flex flex-col gap-3 p-4 pt-0">
          {f.sort !== "date" && <input type="hidden" name="sort" value={f.sort} />}
          {/* Its own boundary: it waits on the forecast, the rest of the fold does not. */}
          <Suspense fallback={null}>
            <SimilarToday f={f} />
          </Suspense>
          <Choices name="period" legend="Period" value={f.period} options={[
            ["season", "This season"],
            ["30d", "Last 30 days"],
            ...recentSeasons(now, 5, who.seasonStart).slice(1).map((p): [string, string] => [p, periodLabel(p)]),
            ["all", "All time"],
          ]} />
          {/* The person picked in the photos above rides along. */}
          {f.skier && <input type="hidden" name="skier" value={f.skier} />}
          {/* Archived ones only while ticked, so an old link still shows what it filters by. */}
          <Ticks
            name="org"
            legend="Organization"
            values={f.org}
            options={orgs.filter((o) => !o.archived_at || f.org.includes(o.id)).map((o) => [o.id, o.name])}
          />
          {(waxers.length > 0 || f.waxer.length > 0) && (
            <Ticks name="waxer" legend="Waxed by" values={f.waxer} options={[...new Set([...waxers, ...f.waxer])].map((w) => [w, w])} />
          )}
          <Ticks name="technique" legend="Technique" values={f.technique} options={TECHNIQUES.map((t) => [t, TECHNIQUE_LABELS[t]])} />
          <Ticks name="mode" legend="Race or recreational" values={f.mode} options={MODES.map((m) => [m, MODE_LABELS[m]])} />
          <Ticks name="venue" legend="Venue" values={f.venue} options={(venues.data ?? []).map((v) => [v.id, v.name])} />
          <Ticks name="ski" legend="Skis" values={f.ski} options={(skis.data ?? []).map((k) => [k.id, k.name])} />
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-semibold">Snow temperature</legend>
            <div className="grid grid-cols-2 gap-3">
              <label className={label}>
                From, °C
                <input name="tmin" type="number" step="any" defaultValue={f.tmin ?? ""} className={field} />
              </label>
              <label className={label}>
                to, °C
                <input name="tmax" type="number" step="any" defaultValue={f.tmax ?? ""} className={field} />
              </label>
            </div>
            <p className="text-sm text-muted">For example −10 to −5.</p>
          </fieldset>
          <Ticks name="snow" legend="Snow type" values={f.snow} options={SNOW_TYPES.map((t) => [t, SNOW_TYPE_LABELS[t]])} />
          <Ticks name="snowhum" legend="Snow humidity" values={f.snowhum} options={HUMIDITY_BANDS.map((b) => [b, HUMIDITY_LABELS[b]])} />
          <Ticks name="airhum" legend="Air humidity" values={f.airhum} options={HUMIDITY_BANDS.map((b) => [b, HUMIDITY_LABELS[b]])} />
          <Ticks name="brand" legend="Brand used" values={f.brand} options={brandNames.map((b) => [b, b])} />
          <Ticks name="glide" legend="Glide rating" values={f.glide.map(String)} options={["5", "4", "3", "2", "1"].map((r) => [r, r])} />
          <Ticks name="grip" legend="Grip rating" values={f.grip.map(String)} options={["5", "4", "3", "2", "1"].map((r) => [r, r])} />
          <Ticks name="kick" legend="Kick" values={f.kick} options={KICK_FEELS.map((k) => [k, KICK_FEEL_LABELS[k]])} />
          {f.product && <input type="hidden" name="product" value={f.product} />}
          <label className={label}>
            Search notes, events and waxes
            <input name="q" type="search" defaultValue={f.q ?? ""} className={field} />
          </label>
          {/* A full page load, so the fold closes and the active filters show below it. */}
          <button type="submit" className="min-h-11 rounded-lg bg-accent font-semibold text-on-accent active:opacity-70">
            Apply Filter
          </button>
        </form>
      </details>

      {/* What the list is filtered by: a plain, compact summary. Changing or
          clearing it happens on the Filter fold above. */}
      {chips.length > 0 && (
        <section aria-label="Active filters" className="rounded-xl border border-line bg-surface px-4 py-3">
          <h2 className="mb-1 text-sm font-semibold">Filtered by</h2>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-0.5 text-sm">
            {summaryRows.map((c) => (
              <div key={c.field} className="contents">
                <dt className="text-muted">{c.field}</dt>
                <dd className="truncate">{c.label}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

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
        <Link href="/history/compare" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line bg-surface px-4 text-sm font-medium active:bg-tile">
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

/** A group of tick boxes: any number, each one sent under the group's name. */
function Ticks({ name, legend, values, options }: { name: string; legend: string; values: string[]; options: [string, string][] }) {
  if (options.length === 0) return null;
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, l]) => (
          <label key={v} className={tick}>
            <input type="checkbox" name={name} value={v} defaultChecked={values.includes(v)} className="size-5" />
            {l}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** A group where one choice is always picked (Period, Whose skis). */
function Choices({ name, legend, value, options }: { name: string; legend: string; value: string; options: [string, string][] }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, l]) => (
          <label key={v} className={tick}>
            <input type="radio" name={name} value={v} defaultChecked={value === v} className="size-5" />
            {l}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * "Days similar to today", the first choice in the Filter fold: the home
 * venue's forecast for the next two hours fills the snow filters. Nothing
 * shows without a home venue or a forecast.
 */
async function SimilarToday({ f }: { f: Filters }) {
  const supabase = await createClient();
  const [venues, today] = await Promise.all([loadVenues(supabase), loadTodayVenue(supabase)]);
  const venue = venues.filter(forecastable).find((v) => v.id === today.id);
  if (!venue) return null;
  const w = (await forecastFor(venue, { hours: 2 })).window;
  if (!w) return null;
  const fields = Object.fromEntries(new URLSearchParams(similarQuery(w)));
  // Already applied (the page opened with these values): shown ticked.
  const now = f as unknown as Record<string, unknown>;
  const initiallyOn = Object.entries(fields).every(([k, v]) => String(now[k] ?? "") === v);
  return (
    <SimilarOption
      fields={fields}
      initiallyOn={initiallyOn}
      detail={`Snow within 3 °C of today's ${deg(Math.round(w.snow_temp_c * 10) / 10)} at ${venue.name}, all seasons, best glide first`}
    />
  );
}
