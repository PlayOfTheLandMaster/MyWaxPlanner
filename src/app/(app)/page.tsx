import { Suspense, cache } from "react";
import { SkierAvatar } from "@/components/skier-avatar";
import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { countSessionsAt, forecastable, loadVenues, type VenueRow } from "@/lib/venues/load";
import { loadTodayVenue } from "@/lib/venues/today-load";
import { LocationPicker } from "@/components/location-picker";
import { fold, foldHead } from "@/components/fold";
import { WeatherFold } from "@/components/weather-fold";
import { FoldOnLeave } from "@/components/fold-on-leave";
import { forecastFor } from "@/lib/weather/window";
import { SnowCheckForm } from "@/components/snow-check-form";
import { checkFor, recordBlocker, RECORD_BLOCKED } from "@/lib/snow/check";
import { loadSnowCheck } from "@/lib/snow/load";
import { draftFromWindow } from "@/lib/history/record";
import { encodeDraft } from "@/lib/plan/draft";
import { HUMIDITY_LABELS, SNOW_TYPE_LABELS } from "@/lib/catalogue/labels";
import { loadSkierContext } from "@/lib/skiers/current";
import { FALLBACK } from "@/lib/profile/name";
import { progress, setupSteps } from "@/lib/setup/steps";
import { SetupChecklist } from "@/components/setup-checklist";
import { isExpert } from "@/lib/profile/style";
import { readerTimeZone } from "@/lib/reader-zone";
import { CARRY_WINDOW_DAYS, nextDay, rewaxAdvised, rootOf } from "@/lib/history/carry";
import { carryOver } from "./history/actions";
import { dayIn } from "@/lib/venues/today";
import { DeviceForecast } from "@/components/device-forecast";
import { todayDate } from "@/lib/today-title";

export const metadata: Metadata = { title: "Today · My Wax Planner" };

// Today has one job: get the skier to "what goes on my skis today?" in as few
// taps as possible, then close the loop afterwards ("How did it go?").
// New accounts see a short getting-started checklist first.

const card = "rounded-xl border border-line bg-surface p-4";

export default function TodayPage({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-4 py-6">
      {/* Coming back to Today, every card starts folded. */}
      <FoldOnLeave />
      <header className="flex items-center justify-between gap-3">
        {/* The date reads the reader's time-zone cookie, so it waits in its own boundary. */}
        <h1 className="min-w-0 text-2xl font-bold">
          Today
          <Suspense fallback={null}>
            {/* One size smaller than "Today". */}
            <span className="text-xl"> - <TodayDate /></span>
          </Suspense>
        </h1>
        <Link
          href="/account"
          aria-label="Account"
          className="flex size-11 items-center justify-center rounded-full border border-line bg-surface active:bg-tile"
        >
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
          </svg>
        </Link>
      </header>
      <Suspense fallback={null}>
        <Saved searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Today />
      </Suspense>
    </main>
  );
}


async function Today() {
  const supabase = await createClient();
  const who = await loadSkierContext();
  const [venues, today, skiCount, box, toolCount, skierCount, theirSkis, snowCheck] = await Promise.all([
    loadVenues(supabase),
    loadTodayVenue(supabase),
    supabase.from("skis").select("id", { count: "exact", head: true }),
    supabase.from("user_products").select("amount_left"),
    supabase.from("user_tools").select("id", { count: "exact", head: true }),
    supabase.from("skiers").select("id", { count: "exact", head: true }),
    // Pairs belonging to whoever is picked: none means a plan for them has no skis to choose.
    (who.current
      ? supabase.from("skis").select("id", { count: "exact", head: true }).eq("skier_id", who.current.id)
      : supabase.from("skis").select("id", { count: "exact", head: true }).is("skier_id", null)),
    loadSnowCheck(supabase),
  ]);

  const home = today.home;
  const waxes = box.data ?? [];
  const steps = setupSteps({ style: who.style, home: home !== null, skiers: skierCount.count ?? 0, skis: skiCount.count ?? 0, waxes: waxes.length, tools: toolCount.count ?? 0 });
  const { todo } = progress(steps);
  const expert = isExpert(who.style);

  // Today's location: picked on this page for every wax job today, else home.
  const usable = venues.filter(forecastable);
  const venue = usable.find((v) => v.id === today.id) ?? usable.find((v) => v.id === home) ?? null;
  // Record a wax job waits until the location and Today's Skiing Conditions are set (the owner's rule).
  const blocked = recordBlocker(venue?.id ?? null, snowCheck, today.day);
  // For ✕ on your own locations: one with sessions asks where they go.
  const sessionsAt = await countSessionsAt(supabase, usable.filter((v) => v.user_id).map((v) => v.id));


  return (
    <>
      {who.me === FALLBACK && (
        // Accounts made before names were asked for: the app says "Me" until one is added.
        <Link href="/account" className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-accent bg-tile px-4 py-2 text-sm active:opacity-70">
          <span>Add your first name and last initial, so the app can name your skis and sessions.</span>
          <span aria-hidden className="text-link">→</span>
        </Link>
      )}
      {/* Who is waxing, and in which mode. No picker on Today: the main
          button names the skier, and the screen it opens (Plan a wax session,
          Record a wax job) has the picker. The mode is the account holder's,
          set in Account, so the pill leads there. */}
      <p className="-mt-2 flex flex-wrap items-center gap-2 text-sm">
        {/* Who is being waxed for: their photo (or an outline) with the name under it. */}
        <span className="text-muted">Waxing for</span>
        <SkierAvatar
          name={who.current ? who.current.name : who.me === FALLBACK ? "My skis" : who.me}
          photo={who.current ? who.current.photo_url : who.mePhoto}
          size="sm"
          selected
        />
        <Link
          href="/account"
          className="inline-flex min-h-11 items-center"
          aria-label={`${expert ? "Expert" : "Guided"} mode. Change in Account`}
        >
          <span className="inline-flex items-center rounded-full border border-line bg-surface px-3 py-1 font-semibold active:bg-tile">
            {expert ? "Expert mode" : "Guided mode"}
          </span>
        </Link>
      </p>

      {/* The checklist covers the account's first pair; this is a skier
          picked later, with none of their own yet. */}
      {(skiCount.count ?? 0) > 0 && theirSkis.count === 0 && (
        <Link
          href={`/wax-box/skis/new?skier=${who.key}`}
          className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-accent bg-tile px-4 py-2 text-sm active:opacity-70"
        >
          <span>
            {who.current ? `${who.current.name} has no skis yet.` : "You have no skis of your own yet."}{" "}
            <span className="text-link underline">Add skis</span>
          </span>
          <span aria-hidden className="text-link">→</span>
        </Link>
      )}

      {todo > 0 && (
        <section className={card} aria-label="Getting started">
          <SetupChecklist steps={steps} next={steps.find((s) => !s.done)?.key} />
        </section>
      )}


      {/* Sessions under way are on the Sessions tab, not here (the owner's call). */}
      {/* Set once here; Plan a wax session and Record a wax job follow it until the day ends. */}
      {usable.length > 0 && (
        <details className={fold}>
          {/* The fold's own arrow opens the list, as on the cards below it. */}
          <summary className={foldHead}>
            <span aria-hidden className="text-2xl leading-none">
              📍
            </span>
            <span className="min-w-0 truncate">
              <span className="text-sm text-muted">Location: </span>
              <span className="font-semibold">{venue?.name ?? "none set"}</span>
              {venue && venue.id === home && <span className="text-sm text-muted"> · home</span>}
            </span>
          </summary>
          <div className="flex flex-col gap-2 px-4 pb-4">
            <p className="text-sm text-muted">
              Wax jobs today use this location until you change it. Each morning it resets to your home venue.
            </p>
            <LocationPicker
              venues={usable.map((v) => ({ id: v.id, name: v.name, region: v.region, own: v.user_id !== null, sessions: sessionsAt.get(v.id) ?? 0 }))}
              current={venue?.id ?? null}
              home={home}
            />
            <Link href="/venues/new?back=today" className="inline-flex min-h-11 items-center gap-2 self-start text-sm text-link underline">
              <span aria-hidden>＋</span> Add a location
            </Link>
          </div>
        </details>
      )}
      {venue ? (
        // The fallback is the two folds' height, so the Plan a wax session button below does not jump when the forecast arrives.
        <Suspense
          fallback={
            <>
              <p className={`${fold} flex min-h-16 items-center px-4 text-muted`}>Loading the forecast for {venue.name}…</p>
              <p className={`${fold} min-h-16`} aria-hidden />
            </>
          }
        >
          <Conditions venue={venue} />
        </Suspense>
      ) : (
        <p className={`${card} text-sm text-muted`}>
          <Link href="/venues" className="text-link underline">
            Pick a home venue
          </Link>{" "}
          to see its conditions here.
        </p>
      )}

      {/* At the bottom: location, weather and the snow are set first, then the wax. */}
      {expert ? (
        // An expert picks their own waxes: the main button records them, and
        // the app's suggestion stays one tap away underneath.
        <>
          {blocked ? (
            // Shown, but not yet a link: the line under it says what comes first.
            <div className="flex flex-col items-center gap-1">
              <span
                aria-disabled
                className="flex min-h-14 w-full items-center justify-center rounded-xl bg-accent px-4 text-lg font-bold text-on-accent opacity-50"
              >
                {who.current ? `Record a wax job for ${who.current.name}` : "Record a wax job"}
              </span>
              <span className="text-sm text-muted">{RECORD_BLOCKED[blocked]}</span>
            </div>
          ) : (
          <Link
              href={venue ? `/history/new?record=1&venue=${venue.id}` : "/history/new?record=1"}
              className="flex min-h-14 items-center justify-center rounded-xl bg-accent px-4 text-lg font-bold text-on-accent active:opacity-70"
            >
              {who.current ? `Record a wax job for ${who.current.name}` : "Record a wax job"}
            </Link>
          )}
          <PlanLink venue={venue} className="-mt-2 inline-flex min-h-11 items-center justify-center self-center text-sm text-link underline">
            What would the app suggest?
          </PlanLink>
        </>
      ) : (
        <>
          <PlanLink venue={venue} className="flex min-h-14 items-center justify-center rounded-xl bg-accent px-4 text-lg font-bold text-on-accent active:opacity-70">
            {who.current ? `Start a wax session for ${who.current.name}` : "Start a wax session"}
          </PlanLink>
          {blocked ? (
            <p className="-mt-2 text-center text-sm text-muted">Already waxed? To record it, {RECORD_BLOCKED[blocked].charAt(0).toLowerCase() + RECORD_BLOCKED[blocked].slice(1).replace(" on Today first.", " above first.")}</p>
          ) : (
          <Link
              href={venue ? `/history/new?record=1&venue=${venue.id}` : "/history/new?record=1"}
              className="-mt-2 inline-flex min-h-11 items-center justify-center self-center text-sm text-link underline"
            >
              Already waxed? Record a wax job
            </Link>
          )}
        </>
      )}
      <Suspense fallback={null}>
        <CarryLink skier={who.key} hasSkiers={who.skiers.length > 0} day={today.day} blocked={blocked !== null} />
      </Suspense>
    </>
  );
}

/**
 * "Skiing on your last wax job? Rate today on it": a later day on a wax job
 * from the last week, not re-waxed, as its own session with today's
 * conditions and rating (the owner's idea). For the skier picked on Today;
 * not for a wax job from today, which is still today's. It needs Today's
 * Skiing Conditions, like Record a wax job, so it waits for them.
 */
async function CarryLink({ skier, hasSkiers, day, blocked }: { skier: string; hasSkiers: boolean; day: string; blocked: boolean }) {
  const supabase = await createClient();
  // A week back from Today's date (the reader's), a day spare for time zones.
  const since = new Date(Date.parse(`${day}T00:00:00Z`) - (CARRY_WINDOW_DAYS + 1) * 86_400_000).toISOString();
  let q = supabase
    .from("wax_session_list")
    .select("id, occurred_at, waxes, glide_rating, grip_rating, carried_from, carry_day")
    .eq("status", "completed")
    .gte("occurred_at", since)
    .neq("waxes", "")
    .order("occurred_at", { ascending: false })
    .limit(1);
  if (hasSkiers) q = skier === "me" ? q.is("skier_id", null) : q.eq("skier_id", skier);
  const [{ data }, tz] = await Promise.all([q, readerTimeZone()]);
  const last = data?.[0] as
    | { id: string; occurred_at: string; waxes: string; glide_rating: number | null; grip_rating: number | null; carried_from: string | null; carry_day: number | null }
    | undefined;
  if (!last || dayIn(new Date(last.occurred_at), tz) === day) return null;

  const root = rootOf(last);
  const { data: days } = await supabase.from("wax_sessions").select("carry_day").eq("carried_from", root);
  const next = nextDay((days ?? []).map((d) => d.carry_day as number | null));
  const rewax = rewaxAdvised(next, [last.glide_rating, last.grip_rating]);

  if (blocked) {
    return (
      <p className="-mt-2 text-center text-sm text-muted">
        Skiing on your last wax job again? Save Today&apos;s Skiing Conditions above first, then rate today on it.
      </p>
    );
  }
  return (
    <form action={carryOver.bind(null, last.id)} className="-mt-2 flex flex-col items-center gap-0.5 text-center">
      <button type="submit" className="inline-flex min-h-11 items-center justify-center text-sm text-link underline">
        Skiing on your last wax job? Rate today on it (day {next})
      </button>
      <span className="text-xs text-muted">{last.waxes}</span>
      {rewax && <span className="text-xs text-danger">Re-waxing is recommended: it is past day 5, or the last rating was low.</span>}
    </form>
  );
}

// One forecast request per venue per page.
const nextTwoHours = cache((venue: VenueRow) => forecastFor(venue, { hours: 2 }));

/**
 * Start a wax session (or What would the app suggest?). With Today's Skiing
 * Conditions saved for this venue and day, it opens the planner straight on
 * the skis with those conditions (the owner's call: the planner's first screen
 * only repeated this page). Otherwise, the planner's first screen. Built here,
 * not by a redirect on that screen, which on the iPad still drew the screen.
 */
function PlanLink({ venue, className, children }: { venue: VenueRow | null; className: string; children: React.ReactNode }) {
  const plain = venue ? `/plan/start?venue=${venue.id}` : "/plan/start";
  const link = (href: string) => (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
  if (!venue) return link(plain);
  return (
    <Suspense fallback={link(plain)}>
      <PlanHref venue={venue} plain={plain} link={link} />
    </Suspense>
  );
}

async function PlanHref({ venue, plain, link }: { venue: VenueRow; plain: string; link: (href: string) => React.ReactNode }) {
  const supabase = await createClient();
  const [result, saved] = await Promise.all([nextTwoHours(venue), loadSnowCheck(supabase)]);
  const w = result.window;
  const check = w ? checkFor(saved, venue.id, w.start.slice(0, 10)) : null;
  return <>{link(w && check ? `/plan/draft?c=${encodeDraft(draftFromWindow(w, check))}` : plain)}</>;
}

async function Conditions({ venue }: { venue: VenueRow }) {
  const supabase = await createClient();
  const [result, saved] = await Promise.all([nextTwoHours(venue), loadSnowCheck(supabase)]);
  if (!result.window) {
    if (result.deviceUrl) return <DeviceForecast url={result.deviceUrl} message={result.error} className={card} />;
    return (
      <p role="alert" className={`${card} text-sm text-danger`}>
        {result.error}
      </p>
    );
  }
  const w = result.window;
  // The venue's own date: the check is for this place, today, wherever the phone is.
  const day = w.start.slice(0, 10);
  const check = checkFor(saved, venue.id, day);
  const temp = (n: number) => `${n > 0 ? "+" : ""}${n}`.replace("-", "−") + " °C";
  return (
    <>
      {/* Folded, the weather is one line: the air temperature and the sky. */}
      <WeatherFold w={w} compact />

      {/* Checked once here, used by every wax job today at this venue. */}
      <details className={fold}>
        <summary className={foldHead}>
          <span className="font-semibold">Today&apos;s Skiing Conditions</span>
          <span className="truncate text-sm text-muted">
            {check
              ? `· ${temp(check.snow_temp_c)} · ${HUMIDITY_LABELS[check.snow_humidity_band].toLowerCase()} · ${SNOW_TYPE_LABELS[check.snow_type].toLowerCase()}`
              : "· Not Entered yet"}
          </span>
        </summary>
        <div className="flex flex-col gap-3 px-4 pb-4">
          <p className="text-sm text-muted">
            {check
              ? "Checked today. Every wax job today at this venue uses these; change them if the snow changes."
              : "Filled in from the forecast. At the trail, a snowball and a glance at the track beat any estimate. Save once; every wax job today uses it."}
          </p>
          <SnowCheckForm
            // A new key after Save or Clear, so the fields show what is now true.
            key={check?.checked_at ?? "forecast"}
            saved={!!check}
            venueId={venue.id}
            estimate={Math.min(0, w.snow_temp_c)}
            day={day}
            initial={
              check ?? {
                snow_temp_c: Math.min(0, w.snow_temp_c),
                snow_humidity_band: w.snow_humidity_band,
                snow_type: w.snow_type,
                track: null,
              }
            }
          />
        </div>
      </details>
    </>
  );
}

/** After a rating made from Today: where the session is now. */
async function Saved({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  if ((await searchParams).saved !== "rated") return null;
  return (
    <p role="status" className="rounded-lg border border-accent bg-tile p-3 text-sm">
      <strong>Rating saved.</strong> The session is in History.
    </p>
  );
}

async function TodayDate() {
  // The cookie first: Next refuses the clock before the page has read the request.
  const tz = await readerTimeZone();
  return todayDate(new Date(), tz);
}
