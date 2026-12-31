import { mainBtn, stickyBar } from "@/components/ui";
import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SkierAvatar, skierTile } from "@/components/skier-avatar";
import type { SkierContext } from "@/lib/skiers/current";
import { HUMIDITY_LABELS, SNOW_TYPE_LABELS } from "@/lib/catalogue/labels";
import { HUMIDITY_BANDS, SNOW_TYPES } from "@/lib/catalogue/vocab";
import { TECHNIQUES, TECHNIQUE_LABELS } from "@/lib/skis/input";
import { activeCount, placesShown, recentSeasons, seasonLabel, toQuery, type Filters } from "@/lib/history/filters";
import { KICK_FEELS, KICK_FEEL_LABELS, MODES, MODE_LABELS } from "@/lib/history/vocab";
import { forecastable, loadVenues } from "@/lib/venues/load";
import { loadTodayVenue } from "@/lib/venues/today-load";
import { forecastFor } from "@/lib/weather/window";
import { nearRange, similarValue, SIMILAR_OFF } from "@/lib/history/similar";
import { loadOrganizations } from "@/lib/organizations/load";
import { waxedByNames } from "@/lib/history/waxed-by";
import { CarryTicks } from "./carry-ticks";
import { TickPulldown } from "./tick-pulldown";

const field = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";
const label = "flex flex-col gap-1 text-sm font-medium";
/** A tick box or a choice in the Filter fold: a whole row to tap, 44 px. */
const tick = "flex min-h-11 items-center gap-2 rounded-lg border border-line px-3 text-sm has-[:checked]:border-accent has-[:checked]:bg-tile";
const deg = (n: number) => `${n > 0 ? "+" : ""}${n}`.replace("-", "−") + " °C";

/**
 * History's way of narrowing sessions, shared by History and Compare
 * sessions' picker (the owner's request, 12 December 2026: one set of
 * filters, so a long history is as quick to search in either). The row of
 * skier photos, the Filter fold and the "Filtered by" summary. Everything
 * lives in the address, so `path` is the page the form and links go to and
 * `keep` the page's own fields that ride along (Compare's ticked sessions).
 */
export async function HistoryFilters({
  f,
  skier,
  who,
  now,
  path,
  keep = [],
  shop = false,
  answers,
}: {
  f: Filters;
  /** The resolved skier: the address's, else the one picked on Today when the account waxes for others. */
  skier: string | undefined;
  who: SkierContext;
  now: Date;
  path: "/history" | "/history/compare";
  keep?: [string, string][];
  /** A shop's: no row of people (it finds a customer by their ID, the owner's call), and its own order of filters. */
  shop?: boolean;
  /** A shop's: what its customers said, for the places to offer under Venue. */
  answers?: Map<string, { place?: string | null }>;
}) {
  const supabase = await createClient();
  const [skis, venues, brands, orgs, waxers] = await Promise.all([
    supabase.from("skis").select("id, name").order("name"),
    supabase.from("venues").select("id, name").order("name"),
    supabase.from("wax_session_list").select("brand_names, venue_name"),
    // A failed read only leaves the Organization group out of the fold.
    loadOrganizations(supabase).catch(() => []),
    // The same for Waxed by.
    waxedByNames(supabase).catch(() => [] as string[]),
  ]);
  const orgName = new Map(orgs.map((o) => [o.id, o.name]));
  const brandNames = [...new Set((brands.data ?? []).flatMap((b) => b.brand_names as string[]))].sort();
  const skiName = new Map((skis.data ?? []).map((k) => [k.id as string, k.name as string]));
  const venueName = new Map((venues.data ?? []).map((v) => [v.id as string, v.name as string]));
  // The places a shop's chart shows, and any ticked in an old address.
  const places = shop ? placesShown([...(brands.data ?? []).map((b) => b.venue_name as string | null), ...[...(answers?.values() ?? [])].map((a) => a.place), ...f.place]) : [];
  const n = activeCount(f);
  const extra = keep.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join("&");
  /** This page with the filters changed, its own fields kept. */
  const link = (change: Partial<Filters>) => {
    const q = toQuery(f, change);
    return `${path}${q}${extra ? `${q ? "&" : "?"}${extra}` : ""}`;
  };
  const clearHref = `${path}${f.skier ? `?skier=${f.skier}` : ""}${extra ? `${f.skier ? "&" : "?"}${extra}` : ""}`;

  // What the list is filtered by, a line per group: ticks in one group read "or".
  type Chip = { field: string; label: string };
  const either = (values: string[], name: (v: string) => string) => values.map(name).join(" or ");
  const chips = (
    [
      f.technique.length > 0 && { field: "Technique", label: either(f.technique, (t) => TECHNIQUE_LABELS[t as "classic"]) },
      f.ski.length > 0 && { field: "Skis", label: either(f.ski, (id) => skiName.get(id) ?? "Skis") },
      f.org.length > 0 && { field: "Organization", label: either(f.org, (id) => orgName.get(id) ?? "Organization") },
      f.waxer.length > 0 && { field: "Waxed by", label: f.waxer.join(" or ") },
      f.rated.length > 0 && { field: "Rated", label: either(f.rated, (r) => r) },
      f.venue.length > 0 && { field: "Venue", label: either(f.venue, (id) => venueName.get(id) ?? "Venue") },
      f.place.length > 0 && { field: "Venue", label: either(f.place, (p) => p) },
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


  const period = (
    <Choices name="period" legend="Period" value={f.period} options={[
        ["season", "This season"],
        ["30d", "Last 30 days"],
        ...recentSeasons(now, 5, who.seasonStart).slice(1).map((p): [string, string] => [p, periodLabel(p)]),
        ["all", "All time"],
      ]} />
  );

  // A failed read of a filter's choices would show empty tick lists, so it is said instead.
  const filtersFailed = [skis, venues, brands].some((r) => r.error);

  return (
    <>
      {filtersFailed && (
        <p role="alert" className="rounded-lg border border-line bg-surface p-3 text-sm text-danger">
          Some filter choices could not be loaded. Your sessions below are all there; reload the page to try the filters again.
        </p>
      )}
      {/* Whose sessions, as on Wax box → Skis (the owner's request): a row of
          photos above the filter, Everyone first. With none picked in the
          address, the skier picked on Today (the owner's call). It only chooses what History
          shows; who is being waxed for is still picked on Today. */}
      {/* Without the row, a list opened for one person says so and has its way back to everyone. */}
      {shop && skier !== undefined && skier !== "all" && (
        <p className="flex flex-wrap items-center gap-x-3 rounded-xl border border-line bg-surface px-4 text-sm">
          <span className="py-2">
            Only <strong>{skier === "me" ? who.me : (who.skiers.find((k) => k.id === skier)?.name ?? "one customer")}</strong>
          </span>
          <Link href={link({ skier: "all" })} className="inline-flex min-h-11 items-center text-link underline">
            Show everyone
          </Link>
        </p>
      )}
      {!shop && who.skiers.length > 0 && (
        <nav aria-label="Whose sessions" className="flex flex-wrap gap-2">
          {[
            { id: "all", name: "Everyone", photo: null as string | null },
            { id: "me", name: who.me, photo: who.mePhoto },
            ...who.skiers.map((k) => ({ id: k.id, name: k.name, photo: k.photo_url ?? null })),
          ].map((o) => (
            <Link
              key={o.id}
              href={link({ skier: o.id })}
              aria-current={skier === o.id ? "true" : undefined}
              aria-label={o.name}
              className={skierTile(skier === o.id)}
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
            <Link href={clearHref} className="ml-auto inline-flex min-h-11 items-center px-1 text-sm font-normal text-link underline">
              Clear
            </Link>
          )}
        </summary>
        {/* A plain GET form: the filters become the page address, so the back
            button and bookmarks just work. */}
        {/* Keyed on the filters in use: Clear changes only the address, and the ticks would have stayed. */}
        <form key={toQuery({ ...f, skier: undefined })} method="get" action={path} className="flex flex-col gap-3 p-4 pt-0">
          {/* First, so Enter in a box applies the filter and does not press Days similar to today. */}
          <button type="submit" tabIndex={-1} aria-hidden className="sr-only">
            Apply Filter
          </button>
          {keep.map(([k, v], i) => (
            <input key={`${k}-${i}`} type="hidden" name={k} value={v} />
          ))}
          {path === "/history/compare" && <CarryTicks />}
          {f.sort !== "date" && <input type="hidden" name="sort" value={f.sort} />}
          {/* Its own boundary: it waits on the forecast, the rest of the fold does not. */}
          <Suspense fallback={null}>
            <SimilarToday f={f} shop={shop} />
          </Suspense>
          {/* A shop's fold is in the order the owner drew (31 December 2026): Rated first, Period beside the pull-downs, no Organization. */}
          {shop ? <Ticks name="rated" legend="Rated" values={f.rated} options={[["Y", "Y"], ["N", "N"]]} /> : period}
          {/* The person picked in the photos above rides along. */}
          {f.skier && <input type="hidden" name="skier" value={f.skier} />}
          {/* Archived ones only while ticked, so an old link still shows what it filters by. */}
          {!shop && (
            <Ticks
              name="org"
              legend="Organization"
              values={f.org}
              options={orgs.filter((o) => !o.archived_at || f.org.includes(o.id)).map((o) => [o.id, o.name])}
            />
          )}
          {(waxers.length > 0 || f.waxer.length > 0) && (
            <Ticks name="waxer" legend="Waxed by" values={f.waxer} options={[...new Set([...waxers, ...f.waxer])].map((w) => [w, w])} />
          )}
          <Ticks name="technique" legend="Technique" values={f.technique} options={TECHNIQUES.map((t) => [t, TECHNIQUE_LABELS[t]])} />
          <Ticks name="mode" legend="Race or recreational" values={f.mode} options={MODES.map((m) => [m, MODE_LABELS[m]])} />
          {shop && period}
          {shop ? (
            <TickPulldown name="place" legend="Venue" values={f.place} options={places.map((p) => [p, p])} />
          ) : (
            <TickPulldown name="venue" legend="Venue" values={f.venue} options={(venues.data ?? []).map((v) => [v.id, v.name])} />
          )}
          <TickPulldown name="ski" legend="Skis" values={f.ski} options={(skis.data ?? []).map((k) => [k.id, k.name])} />
          {/* Beside Venue and Skis, the other long pull-downs: at the foot of the fold, below the humidity groups, it was missed. */}
          <TickPulldown name="brand" legend="Brand used" values={f.brand} options={brandNames.map((b) => [b, b])} />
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
          <TickPulldown name="snow" legend="Snow type" values={f.snow} options={SNOW_TYPES.map((t) => [t, SNOW_TYPE_LABELS[t]])} />
          {/* Humidity and Kick are left out for a shop: no wax job of its own holds them. */}
          {!shop && <Ticks name="snowhum" legend="Snow humidity" values={f.snowhum} options={HUMIDITY_BANDS.map((b) => [b, HUMIDITY_LABELS[b]])} />}
          {!shop && <Ticks name="airhum" legend="Air humidity" values={f.airhum} options={HUMIDITY_BANDS.map((b) => [b, HUMIDITY_LABELS[b]])} />}
          <Ticks name="glide" legend="Glide rating" values={f.glide.map(String)} options={["5", "4", "3", "2", "1"].map((r) => [r, r])} />
          <Ticks name="grip" legend="Grip rating" values={f.grip.map(String)} options={["5", "4", "3", "2", "1"].map((r) => [r, r])} />
          {!shop && <Ticks name="kick" legend="Kick" values={f.kick} options={KICK_FEELS.map((k) => [k, KICK_FEEL_LABELS[k]])} />}
          {f.product && <input type="hidden" name="product" value={f.product} />}
          <label className={label}>
            Search notes, events and waxes
            <input name="q" type="search" defaultValue={f.q ?? ""} className={field} />
          </label>
          {/* A full page load, so the fold closes and the active filters show below it. Always in sight: at the foot of the fold it was missed (the owner, 31 December 2026). */}
          <div className={`${stickyBar} -mb-4 rounded-b-xl`}>
            <button type="submit" className={mainBtn}>
              Apply Filter
            </button>
          </div>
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

    </>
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
 * venue's forecast for the next two hours sets the snow filters. One press
 * applies it and a second takes it off. It is a plain submit button whose value
 * says it all (parseFilters): it once filled in the boxes below and waited for
 * Apply Filter, out of sight at the foot of the fold, and that tap was missed.
 * Nothing shows without a home venue or a forecast.
 */
async function SimilarToday({ f, shop }: { f: Filters; shop: boolean }) {
  const supabase = await createClient();
  const [venues, today] = await Promise.all([loadVenues(supabase), loadTodayVenue(supabase)]);
  const venue = venues.filter(forecastable).find((v) => v.id === today.id);
  if (!venue) return null;
  const w = (await forecastFor(venue, { hours: 2 })).window;
  if (!w) return null;
  // On, and the range not changed by hand since. By the snow it was pressed for, as the forecast moves within the hour.
  const applied = f.near === undefined ? null : nearRange(f.near);
  const on = applied !== null && f.tmin === applied.tmin && f.tmax === applied.tmax;
  const snow = on && f.near !== undefined ? f.near : w.snow_temp_c;
  return (
    <>
      {on && <input type="hidden" name="near" value={f.near} />}
      <button
        type="submit"
        name="similar"
        // No shop's job knows its snow's humidity, so asking for it would find none.
        value={on ? SIMILAR_OFF : similarValue(snow, shop ? undefined : w.snow_humidity_band)}
        aria-pressed={on}
        className={`flex min-h-11 items-start gap-3 rounded-lg border px-3 py-2 text-left active:bg-tile ${on ? "border-accent bg-tile" : "border-line bg-surface"}`}
      >
        {/* A tick box drawn, so on and off read at a glance. */}
        <span
          aria-hidden
          className={`mt-0.5 flex size-5 flex-none items-center justify-center rounded border-2 text-xs font-bold ${on ? "border-accent bg-accent text-on-accent" : "border-muted"}`}
        >
          {on ? "✓" : ""}
        </span>
        <span className="flex flex-col">
          <span className="font-semibold">Days similar to today</span>
          <span className="text-sm text-muted">
            {on
              ? "On. Tap to take it off."
              : `One tap lists days with snow within 3 °C of today's ${deg(Math.round(snow * 10) / 10)} at ${venue.name}, all seasons, best glide first`}
          </span>
        </span>
      </button>
    </>
  );
}
