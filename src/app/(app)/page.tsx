import { Suspense, cache } from "react";
import { SkierAvatar } from "@/components/skier-avatar";
import { SkierPicker } from "@/components/skier-picker";
import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { countSessionsAt, forecastable, loadVenues, type VenueRow } from "@/lib/venues/load";
import { loadTodayVenue } from "@/lib/venues/today-load";
import { LocationPicker } from "@/components/location-picker";
import { foldHead, panel } from "@/components/fold";
import { WeatherFold } from "@/components/weather-fold";
import { FoldOnLeave } from "@/components/fold-on-leave";
import { forecastFor } from "@/lib/weather/window";
import { SnowCheckForm } from "@/components/snow-check-form";
import { UseForecastButton } from "@/components/use-forecast-button";
import { checkFor, recordBlocker, RECORD_BLOCKED } from "@/lib/snow/check";
import { loadSnowCheck } from "@/lib/snow/load";
import { draftFromWindow } from "@/lib/history/record";
import { encodeDraft } from "@/lib/plan/draft";
import { HUMIDITY_LABELS, SNOW_TYPE_LABELS } from "@/lib/catalogue/labels";
import { loadSkierContext } from "@/lib/skiers/current";
import { FALLBACK } from "@/lib/profile/name";
import { loadWaxesFor } from "@/lib/profile/waxes-for-load";
import { firstToDo, progress, setupSteps } from "@/lib/setup/steps";
import { SetupChecklist } from "@/components/setup-checklist";
import { isExpert } from "@/lib/profile/style";
import { SubmitButton } from "@/components/submit-button";
import { setWaxingStyle } from "./account/actions";
import { readerTimeZone } from "@/lib/reader-zone";
import { CARRY_WINDOW_DAYS } from "@/lib/history/carry";
import { addDays } from "@/lib/history/past-day";
import { dayIn } from "@/lib/venues/today";
import { DeviceForecast } from "@/components/device-forecast";
import { todayDate } from "@/lib/today-title";
import { nextToRate, waitingForRating } from "@/lib/history/stage";
import { dayIn as dayOn } from "@/lib/history/groups";
import { TECHNIQUE_LABELS } from "@/lib/skis/input";
import { mainBtn, pageMain } from "@/components/ui";
import { SkiDayChoice } from "@/components/ski-day-choice";
import { skiDays } from "@/lib/plan/ski-day";
import { loadShop } from "@/lib/shop/load";
import { ShopToday } from "@/components/shop/shop-today";

export const metadata: Metadata = { title: "Today · My Wax Planner" };

// Today has one job: get the skier to "what goes on my skis today?" in as few
// taps as possible, then close the loop afterwards ("How did it go?").
// New accounts see a short getting-started checklist first.

const card = "rounded-xl border border-line bg-surface p-4";

export default function TodayPage({ searchParams }: PageProps<"/">) {
  return (
    <main className={pageMain}>
      {/* Coming back to Today, every card starts folded. */}
      <FoldOnLeave />
      <header className="flex items-center justify-between gap-3">
        {/* The date reads the reader's time-zone cookie, so it waits in its own boundary. */}
        <div className="min-w-0">
          <h1 className="text-4xl font-bold">Today</h1>
          {/* The date on its own line under the heading (the owner's design pick, step 1). */}
          <Suspense fallback={null}>
            <p className="text-muted">
              <TodayDate />
            </p>
          </Suspense>
        </div>
        <Link
          href="/account"
          aria-label="Account"
          // The side menu (lg) has its own Account link.
          className="flex size-11 items-center justify-center rounded-full border border-line bg-surface active:bg-tile lg:hidden"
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
  const shop = await loadShop();
  if (shop) return <ShopToday shop={shop} supabase={supabase} />;
  const who = await loadSkierContext();
  const [venues, today, skiCount, box, toolCount, skierCount, theirSkis, snowCheck, waxesFor, orgCount] = await Promise.all([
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
    loadWaxesFor(),
    supabase.from("organizations").select("id", { count: "exact", head: true }).is("archived_at", null),
  ]);

  const home = today.home;
  const waxes = box.data ?? [];
  const steps = setupSteps({ style: who.style, home: home !== null, skiers: skierCount.count ?? 0, skis: skiCount.count ?? 0, waxes: waxes.length, tools: toolCount.count ?? 0, waxesFor, organizations: orgCount.count ?? 0 });
  const { todo } = progress(steps);
  // A count that failed reads as zero, and the checklist would then ask for
  // skis or waxes already added. Leave the checklist (and the "no skis yet"
  // note) out when any count failed, rather than take Today down for it.
  const countsRead = ![skiCount, box, toolCount, skierCount, theirSkis, orgCount].some((r) => r.error);
  const expert = isExpert(who.style);

  // Today's location: picked on this page for every wax job today, else home.
  const usable = venues.filter(forecastable);
  const venue = usable.find((v) => v.id === today.id) ?? usable.find((v) => v.id === home) ?? null;
  // Record a wax job waits until the location and Today's Skiing Conditions are set (the owner's rule).
  const blocked = recordBlocker(venue?.id ?? null, snowCheck, today.day);
  // For ✕ on your own locations: one with sessions asks where they go.
  const sessionsAt = await countSessionsAt(supabase, usable.filter((v) => v.user_id).map((v) => v.id));


  // "When will you ski?" (SkiDayChoice): only with a location, as a later day's forecast is that venue's.
  const days = skiDays(today.day);
  // Always drawn, even with no venue: Not sure yet needs none (it took the
  // place of Today's Wax for a future ski button).
  const withDays = (todayButton: React.ReactNode, label: string, className: string) => (
    <SkiDayChoice
      days={days}
      venueId={venue?.id ?? null}
      today={todayButton}
      label={label}
      unsureLabel="Record waxes for a later ski"
      className={className}
      recordsOwn={expert}
    />
  );
  // For an expert these two are for today only, so they go inside the day's choice.
  const carry = (
    <Suspense fallback={null}>
      <CarryLink day={today.day} skierId={who.current?.id ?? null} />
    </Suspense>
  );
  // While Today's button waits for today's conditions, a wax job skied on an
  // earlier day can still be recorded: that day's conditions are asked on the
  // form (the owner's request, 9 December).
  const earlierDay = (
    <Link
      href={`/history/new?record=1&day=${addDays(today.day, -1)}`}
      className="-mt-2 inline-flex min-h-11 items-center justify-center self-center text-sm text-link underline"
    >
      Record a wax job from an earlier day
    </Link>
  );

  return (
    <>
      {who.me === FALLBACK && (
        // Accounts made before names were asked for: the app says "Me" until one is added.
        <Link href="/account" className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-accent bg-tile px-4 py-2 text-sm active:opacity-70">
          <span>Add your first name and last initial, so the app can name your skis and sessions.</span>
          <span aria-hidden className="text-link">→</span>
        </Link>
      )}
      {/* Who is waxing, and in which mode. Tapping the photo opens the
          picker here (the owner's request), so changing skier never leaves
          Today. The mode is the account holder's: a tap on the pill switches
          it here (the owner's idea, 22 December 2026; it led to Account). */}
      <div className="-mt-2 flex flex-wrap items-start gap-2 text-sm">
        {who.skiers.length > 0 ? (
          // Keyed on the picked skier, so the picker folds shut again once a pick lands.
          <details key={who.key} className="group flex-1">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
              <span className="shrink-0 whitespace-nowrap text-muted">Waxing for</span>
              <span className="rounded-xl active:bg-tile">
                <SkierAvatar
                  name={who.current ? who.current.name : who.me === FALLBACK ? "My skis" : who.me}
                  photo={who.current ? who.current.photo_url : who.mePhoto}
                  size="sm"
                  named
                />
              </span>
              <span className="text-link underline group-open:hidden">Change</span>
              <span className="hidden text-link underline group-open:inline">Close</span>
            </summary>
            <div className="pt-2">
              <SkierPicker skiers={who.skiers} current={who.key} me={who.me} mePhoto={who.mePhoto} />
            </div>
          </details>
        ) : (
          <span className="flex min-w-0 flex-1 items-center gap-2">
            <span className="shrink-0 whitespace-nowrap text-muted">Waxing for</span>
            <SkierAvatar
              name={who.me === FALLBACK ? "My skis" : who.me}
              photo={who.mePhoto}
              size="sm"
              named
            />
          </span>
        )}
        <form action={setWaxingStyle.bind(null, expert ? "guided" : "expert")}>
          <SubmitButton
            pendingLabel="Switching…"
            aria-label={expert ? "Expert mode. Switch to Guided mode" : "Guided mode. Switch to Expert mode"}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-accent bg-surface px-4 font-semibold active:bg-tile"
          >
            {expert ? "Expert mode" : "Guided mode"}
            <span aria-hidden className="text-link">⇄</span>
          </SubmitButton>
        </form>
      </div>

      {/* The checklist covers the account's first pair; this is a skier
          picked later, with none of their own yet. */}
      {countsRead && (skiCount.count ?? 0) > 0 && theirSkis.count === 0 && (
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

      {countsRead && todo > 0 && (
        <section className={card} aria-label="Getting started">
          <SetupChecklist steps={steps} next={firstToDo(steps)?.key} />
        </section>
      )}

      <Suspense fallback={null}>
        <RatingReminder />
      </Suspense>


      {/* Sessions under way are on the Sessions tab, not here (the owner's call). */}
      {/* Set once here; Plan a wax session and Record a wax job follow it until the day ends. */}
      {/* Location, weather and Skiing Conditions: one panel, a row each (the owner's redesign, step 3). */}
      <div className={panel}>
        {usable.length > 0 && (
          // Keyed on the location, so the card folds shut once a new one is picked (the owner's call).
          <details key={venue?.id ?? "none"}>
            {/* The fold's own arrow opens the list, as on the cards below it. */}
            <summary className={foldHead}>
              <span aria-hidden className="text-2xl leading-none">
                📍
              </span>
              {/* Wraps rather than cutting a long name off. */}
              <span className="min-w-0">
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
                <p className="flex min-h-16 items-center px-4 text-muted">Loading the forecast for {venue.name}…</p>
                <p className="min-h-16" aria-hidden />
              </>
            }
          >
            <Conditions venue={venue} />
          </Suspense>
        ) : (
          <p className="p-4 text-sm text-muted">
            <Link href="/venues" className="text-link underline">
              Pick a home venue
            </Link>{" "}
            to see its conditions here.
          </p>
        )}
      </div>

      {/* At the bottom: location, weather and the snow are set first, then the
          day, then the wax. */}
      {expert ? (
        // An expert picks their own waxes: the main button records them, and
        // the app's suggestion is the last link on the page. The day sets all
        // of it, as for a guided waxer (the owner's yes, 23 December 2026).
        withDays(
          <div className="flex flex-col gap-5">
            {blocked ? (
              // Shown, but not yet a link: the line under it says what comes first.
              // Dark text on the tile, not muted grey: the owner found grey too faint to read.
              <div className="flex flex-col items-center gap-1">
                <span
                  aria-disabled
                  className="flex min-h-14 w-full items-center justify-center rounded-xl border border-accent bg-tile px-4 text-lg font-bold text-ink"
                >
                  Record a wax job
                </span>
                <span className="text-sm text-ink">{RECORD_BLOCKED[blocked].replace(" on Today first.", " above first.")}</span>
              </div>
            ) : (
              <Link
                href={venue ? `/history/new?record=1&venue=${venue.id}` : "/history/new?record=1"}
                className="flex min-h-14 items-center justify-center rounded-xl bg-accent px-4 text-lg font-bold text-on-accent active:opacity-70"
              >
                Record a wax job
              </Link>
            )}
            {carry}
            {blocked ? (
              earlierDay
            ) : (
              <PlanLink venue={venue} className="inline-flex min-h-11 items-center justify-center self-center text-sm text-link underline">
                What would the app suggest?
              </PlanLink>
            )}
          </div>,
          "What would the app suggest for {day}?",
          `${mainBtn} w-full`,
        )
      ) : (
        // Waits for Today's Skiing Conditions, like Record (the owner's call):
        // with them saved, the button opens the planner on the skis, and the
        // planner's own conditions screen is never needed on the way in.
        // A later day (the owner's idea, 19 December 2026) skips that wait:
        // its snow is the forecast's estimate. Today stays the default.
        withDays(
          blocked ? (
            <div className="flex flex-col items-center gap-1">
              <span
                aria-disabled
                className="flex min-h-14 w-full items-center justify-center rounded-xl border border-accent bg-tile px-4 text-lg font-bold text-ink"
              >
                Start a new wax session
              </span>
              <span className="text-sm text-ink">{RECORD_BLOCKED[blocked].replace(" on Today first.", " above first.")}</span>
            </div>
          ) : (
            <PlanLink venue={venue} className="flex min-h-14 items-center justify-center rounded-xl bg-accent px-4 text-lg font-bold text-on-accent active:opacity-70">
              Start a new wax session
            </PlanLink>
          ),
          "Start a wax session for {day}",
          `${mainBtn} w-full`,
        )
      )}
      {!expert && carry}
      {/* Today's buttons never add the skier's name (the owner's call): the
          "Waxing for" photo above already says whose skis these are. */}
      {/* A guided waxer's way to record a wax job, the last thing on Today
          (the owner's call). Not shown while blocked: the line under Start a
          wax session already says what comes first. */}
      {!expert && !blocked && (
        <Link
          href={venue ? `/history/new?record=1&venue=${venue.id}` : "/history/new?record=1"}
          className="-mt-2 inline-flex min-h-11 items-center justify-center self-center text-sm text-link underline"
        >
          Record a missing wax job
        </Link>
      )}
      {!expert && blocked && earlierDay}
    </>
  );
}

/**
 * One line when sessions are skied and not rated (the workflow review): an
 * unrated session waits on the Sessions tab with nothing reminding anyone,
 * and the suggestions learn only from ratings. A count and a link, not a
 * list: Today lists no sessions (the owner's call). Everyone the account
 * waxes for, as the Sessions tab shows them. A failed read shows nothing; the
 * line is only a reminder.
 */
async function RatingReminder() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wax_sessions")
    .select("occurred_at, waxed_at, done_at, awaiting_ski")
    .eq("status", "planned")
    .limit(200);
  if (error) return null;
  const n = waitingForRating((data ?? []) as { occurred_at: string; waxed_at: string | null; done_at: string | null; awaiting_ski: boolean }[], new Date());
  if (n === 0) return null;
  return (
    <Link
      href="/plan"
      className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-line border-l-4 border-l-done-edge bg-done px-4 py-2 text-sm active:opacity-70"
    >
      <span>
        <strong>
          {n} {n === 1 ? "session is" : "sessions are"} waiting for a rating.
        </strong>{" "}
        Open My Sessions and tap a green one. Ratings are how the app learns which waxes work for you.
      </span>
      <span aria-hidden className="shrink-0 text-link">
        →
      </span>
    </Link>
  );
}

/**
 * Record a ski on previously waxed skis (the owner's idea): when the skier picked
 * above has a pair waxed in the last 30 days (not today), a button to the
 * list of those pairs (theirs only), where one is picked and today's session
 * made on that wax, not re-waxed.
 */
async function CarryLink({ day, skierId }: { day: string; skierId: string | null }) {
  const supabase = await createClient();
  const since = new Date(Date.parse(`${day}T00:00:00Z`) - (CARRY_WINDOW_DAYS + 1) * 86_400_000).toISOString();
  const list = supabase.from("wax_session_list").select("occurred_at");
  const [{ data, error }, tz] = await Promise.all([
    (skierId ? list.eq("skier_id", skierId) : list.is("skier_id", null))
      .eq("status", "completed")
      .gte("occurred_at", since)
      .neq("waxes", "")
      .order("occurred_at", { ascending: true })
      .limit(1),
    readerTimeZone(),
  ]);
  const oldest = data?.[0] as { occurred_at: string } | undefined;
  // A pair waxed for a future ski is listed there too, for its first day.
  const waitingQ = supabase.from("wax_sessions").select("id", { count: "exact", head: true });
  const { count: waiting, error: waitingError } = await (skierId ? waitingQ.eq("skier_id", skierId) : waitingQ.is("skier_id", null))
    .eq("awaiting_ski", true)
    .eq("status", "planned");
  // Only today's wax jobs: nothing to carry on from yet. A read that failed
  // still shows the button: /carry says why its list is empty, while a
  // missing button says nothing at all.
  const unknown = !!error || !!waitingError;
  if (!unknown && (!oldest || dayIn(new Date(oldest.occurred_at), tz) === day) && !waiting) return null;
  return (
    <Link
      href="/carry"
      className="-mt-2 flex min-h-11 items-center justify-center rounded-xl border border-accent px-4 font-semibold text-link active:bg-tile"
    >
      Record a ski on previously waxed skis
    </Link>
  );
}

// One forecast request per venue per page.
const nextTwoHours = cache((venue: VenueRow) => forecastFor(venue, { hours: 2 }));
// A plan looks four hours ahead (the owner's call, the enhancement batch's
// item 3): its waxes are judged over that window's low and high air.
const PLAN_HOURS = 4;
const planWindow = cache((venue: VenueRow) => forecastFor(venue, { hours: PLAN_HOURS }));

/**
 * Start a new wax session (or What would the app suggest?). With Today's Skiing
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
  const [result, saved] = await Promise.all([planWindow(venue), loadSnowCheck(supabase)]);
  const w = result.window;
  const check = w ? checkFor(saved, venue.id, w.start.slice(0, 10)) : null;
  return <>{link(w && check ? `/plan/draft?c=${encodeDraft(draftFromWindow(w, check))}` : plain)}</>;
}

async function Conditions({ venue }: { venue: VenueRow }) {
  const supabase = await createClient();
  const [result, saved] = await Promise.all([nextTwoHours(venue), loadSnowCheck(supabase)]);
  if (!result.window) {
    if (result.deviceUrl) return <DeviceForecast url={result.deviceUrl} message={result.error} className="p-4" />;
    return (
      <p role="alert" className="p-4 text-sm text-danger">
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
      <WeatherFold w={w} compact className="" venue={false} />

      {/* Checked once here, used by every wax job today at this venue. */}
      <details>
        <summary className={foldHead}>
          {/* The state on its own line, so it is never cut off on a phone. */}
          <span className="min-w-0">
            <span className="block font-semibold">Today&apos;s Skiing Conditions</span>
            <span className="block text-sm text-muted">
              {check
                ? `${temp(check.snow_temp_c)} · ${HUMIDITY_LABELS[check.snow_humidity_band].toLowerCase()} · ${SNOW_TYPE_LABELS[check.snow_type].toLowerCase()}`
                : `From the forecast: ${temp(Math.min(0, w.snow_temp_c))} · ${HUMIDITY_LABELS[w.snow_humidity_band].toLowerCase()} · ${SNOW_TYPE_LABELS[w.snow_type].toLowerCase()}`}
            </span>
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
      {/* One tap to accept the forecast (the UX plan, 3.1): Start waits for saved conditions, every morning. */}
      {!check && (
        <UseForecastButton
          venueId={venue.id}
          day={day}
          forecast={{ snow_temp_c: Math.min(0, w.snow_temp_c), snow_humidity_band: w.snow_humidity_band, snow_type: w.snow_type, track: null }}
        />
      )}
    </>
  );
}

/**
 * After a rating: where the session is now, and "Rate the next one" when
 * another is waiting (the workflow review, item 15): it opens that session on
 * How did it go?, two taps fewer than Today, Sessions, then the card. Same day
 * as the one just rated first, then older days; everyone the account waxes
 * for, as the reminder counts them. A failed read only drops the button.
 */
async function Saved({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const params = await searchParams;
  if (params.saved !== "rated") return null;
  const ratedId = typeof params.rated === "string" ? params.rated : null;
  const supabase = await createClient();
  const [{ data }, rated, tz, who] = await Promise.all([
    supabase
      .from("wax_sessions")
      .select("id, occurred_at, waxed_at, done_at, awaiting_ski, technique, ski:skis (name), skier:skiers (name)")
      .eq("status", "planned")
      .limit(200),
    ratedId ? supabase.from("wax_sessions").select("occurred_at").eq("id", ratedId).maybeSingle() : Promise.resolve({ data: null }),
    readerTimeZone(),
    loadSkierContext(),
  ]);
  type Row = {
    id: string;
    occurred_at: string;
    waxed_at: string | null;
    done_at: string | null;
    awaiting_ski: boolean;
    technique: "classic" | "skate";
    ski: { name: string } | null;
    skier: { name: string } | null;
  };
  const dayOf = (iso: string) => dayOn(iso, tz);
  const ratedAt = (rated.data as { occurred_at: string } | null)?.occurred_at;
  const next = nextToRate((data ?? []) as unknown as Row[], ratedAt ? dayOf(ratedAt) : null, dayOf, new Date());
  // Whose skis, when the account waxes for more than one person.
  const name = next
    ? [who.skiers.length > 0 ? (next.skier?.name ?? who.me) : null, TECHNIQUE_LABELS[next.technique], next.ski?.name].filter(Boolean).join(" · ")
    : "";
  return (
    <div role="status" className="flex flex-col gap-2 rounded-lg border border-accent bg-tile p-3 text-sm">
      <p>
        <strong>Rating saved.</strong> The session is in History.
      </p>
      {next && (
        <Link
          href={`/session/${next.id}#rate`}
          className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-accent bg-surface px-4 py-2 font-semibold text-link active:bg-tile"
        >
          <span className="min-w-0 truncate">Rate the next one: {name}</span>
          <span aria-hidden className="shrink-0">
            →
          </span>
        </Link>
      )}
    </div>
  );
}

async function TodayDate() {
  // The cookie first: Next refuses the clock before the page has read the request.
  const tz = await readerTimeZone();
  return todayDate(new Date(), tz);
}
