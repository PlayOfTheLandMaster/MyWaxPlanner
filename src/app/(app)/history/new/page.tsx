import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { BackLink } from "@/components/nav-trail";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { loadFormOptions, loadSession } from "@/lib/history/load";
import { SessionForm, type SessionInitial } from "../session-form";
import { saveSession } from "../actions";
import { RecordForm } from "../record-form";
import { SkierBanner } from "@/components/skier-banner";
import { loadSkierContext } from "@/lib/skiers/current";
import { isExpert } from "@/lib/profile/style";
import { formOwner, skisOf } from "@/lib/skis/owner";
import { forecastable, loadVenues, type VenueRow } from "@/lib/venues/load";
import { loadTodayVenue } from "@/lib/venues/today-load";
import { loadSnowCheck } from "@/lib/snow/load";
import { recordBlocker, RECORD_BLOCKED } from "@/lib/snow/check";
import { forecastFor } from "@/lib/weather/window";
import type { FormOptions } from "@/lib/history/load";
import { readerTimeZone } from "@/lib/reader-zone";
import { dayLabel, localToIso, pastDays, PARTS, PART_LABELS, PAST_DAYS, readPart, readPastDay, type Part } from "@/lib/history/past-day";
import { NavSelect } from "@/app/(app)/carry/nav-select";
import { pageMain } from "@/components/ui";
import { loadShop } from "@/lib/shop/load";

export const metadata: Metadata = { title: "Record a wax job · My Wax Planner" };

export default function NewSessionPage({ searchParams }: PageProps<"/history/new">) {
  return (
    <main className={pageMain}>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Form searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Form({ searchParams }: { searchParams: PageProps<"/history/new">["searchParams"] }) {
  const sp = await searchParams;
  const from = sp.from;
  // "Record today's wax" (the expert's main button on Today): set to now, at
  // the venue Today showed, with its forecast saved alongside.
  const record = sp.record === "1";
  // Waxed, not skied on yet (the owner's request): no venue, forecast or
  // Today's conditions, so none of Record's waiting applies.
  // A shop never knows the day or the place, so every wax job of its is one
  // (the owner's request, 29 December 2026).
  const shop = await loadShop();
  const later = record && (sp.later === "1" || (shop !== null && from === undefined));
  const supabase = await createClient();
  const [allOptions, source, who, venues, today, snowCheck, tz] = await Promise.all([
    loadFormOptions(supabase),
    typeof from === "string" ? loadSession(supabase, from) : Promise.resolve(null),
    loadSkierContext(),
    record ? loadVenues(supabase) : Promise.resolve([]),
    record ? loadTodayVenue(supabase) : Promise.resolve(null),
    record ? loadSnowCheck(supabase) : Promise.resolve(null),
    readerTimeZone(),
  ]);
  // A wax job skied on an earlier day, recorded afterwards (the owner's
  // request, 9 December 2026), up to PAST_DAYS back: that day's weather, no
  // wait for Today's Skiing Conditions, and it opens on How did it go?.
  const past = record && !later && today ? readPastDay(sp.day, today.day) : null;
  const part = readPart(sp.part);
  const home = today?.id ?? null;
  // Only the skis of the person this session is for: the skier picked on
  // Today, or for "Repeat this prep" whoever the copied session was for.
  const owner = formOwner(allOptions.skis, source, who.current?.id ?? null);
  const options = { ...allOptions, skis: skisOf(allOptions.skis, owner) };
  // Whose skis the form lists, by name: "Anna E's Skis".
  const ownerName = owner ? (who.skiers.find((k) => k.id === owner)?.name ?? who.me) : who.me;

  // "Use this session for today's wax job" (was Use this wax today, and Repeat this prep): the same skis, layers and finish as a past session,
  // planned for now. Ratings, conditions and race details start empty.
  // Layers whose wax has left the box are kept, by name.
  const boxIds = new Set(options.waxes.map((w) => w.id));
  // The venue Today showed, else today's location (set on Today, else home).
  const venueId = typeof sp.venue === "string" ? sp.venue : home;
  const recordVenue = record ? (venues.filter(forecastable).find((v) => v.id === venueId) ?? null) : null;
  const initial: SessionInitial | undefined = source
    ? {
        occurred_at: new Date().toISOString(),
        status: "planned",
        technique: source.technique,
        ski_id: source.ski_id,
        mode: source.mode,
        venue_id: source.venue_id,
        event_name: null,
        event_distance_km: null,
        event_result: null,
        finish_notes: source.finish_notes,
        finish_tags: source.finish_tags,
        glide_rating: null,
        grip_rating: null,
        durability_rating: null,
        durability_km: null,
        durability_hours: null,
        kick_feel: null,
        notes: null,
        actual: null,
        layers: source.layers.map((l) => {
          const inBox = l.user_product_id !== null && boxIds.has(l.user_product_id);
          return {
            zone: l.zone,
            layer_role: l.layer_role ?? "",
            user_product_id: inBox ? (l.user_product_id as string) : "",
            custom_product: inBox ? "" : (l.custom_product ?? (l.product ? `${l.product.brand.name} ${l.product.name}` : "")),
            method: l.method ?? "",
            iron_temp_c: l.iron_temp_c === null ? "" : String(l.iron_temp_c),
            passes: l.passes === null ? "" : String(l.passes),
            scrape_brush_steps: l.scrape_brush_steps ?? "",
          };
        }),
      }
    : undefined;

  // Record a wax job starts only once Today has a location and Today's
  // Skiing Conditions for it (the owner's rule); Today holds its buttons back
  // too, and this covers a bookmark or a back button.
  if (later)
    return (
      <>
        <div>
          <BackLink fallback="/" />
          <h1 className="text-2xl font-bold">
            {shop ? "Record a wax job" : who.current ? `Wax for a future ski for ${who.current.name}` : "Wax for a future ski"}
          </h1>
          <p className="text-sm text-muted">
            {shop
              ? "Pick the customer, then their skis, and enter what went on."
              : "For skis waxed now for a day not known yet. Enter when you waxed and what went on. On the day you ski it, open it on the Sessions tab and tap Skied today: it takes that day’s location and conditions, and you rate it after skiing."}
          </p>
        </div>
        <SkierBanner />
        <SessionForm
          options={options}
          save={saveSession.bind(null, null)}
          initial={{ ...blankAt(null), occurred_at: new Date().toISOString() }}
          submitLabel="Save"
          cancelHref="/"
          hidden={{ record: "1", later: "1" }}
          skiOwner={owner}
          skiOwnerName={ownerName}
          draftName={`later:${owner ?? "me"}`}
        />
      </>
    );

  const blocked = record && !past ? recordBlocker(recordVenue?.id ?? null, snowCheck, today?.day ?? "") : null;
  const when = record && today ? <WhenSkied today={today.day} past={past} part={part} /> : null;
  if (blocked)
    return (
      <>
        <div>
          <BackLink fallback="/" />
          <h1 className="text-2xl font-bold">Record a wax job</h1>
        </div>
        {when}
        <section className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
          <p>{RECORD_BLOCKED[blocked]}</p>
          <p className="text-sm text-muted">Every wax job today uses Today&apos;s location and its skiing conditions, so they come first.</p>
          <Link
            href="/"
            className="flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 font-semibold text-on-accent active:opacity-70"
          >
            Go to Today
          </Link>
          <Link href="/history/new?record=1&later=1" className="inline-flex min-h-11 items-center self-center text-sm text-link underline">
            Waxed, but not skiing on it today? Wax for a future ski
          </Link>
        </section>
      </>
    );

  if (record)
    return (
      <Record
        options={options}
        initial={initial}
        source={source}
        venue={recordVenue}
        me={who.me}
        // A copy is for the skier of the job it came from, whoever is picked on Today.
        skierName={source ? (owner ? ownerName : null) : (who.current?.name ?? null)}
        expert={isExpert(who.style)}
        owner={owner}
        ownerName={ownerName}
        when={when}
        past={past ? { day: past, part, tz } : null}
      />
    );

  return (
    <>
      <div>
        <BackLink fallback={source ? `/history/${source.id}` : "/history"}>{source ? "✕ Cancel" : undefined}</BackLink>
        <h1 className="text-2xl font-bold">{source ? "Repeat a prep" : "Record a wax job"}</h1>
        {source && <p className="text-sm text-muted">Copied from a past session. Change anything before saving.</p>}
      </div>
      {!source && <SkierBanner />}
      <SessionForm
        options={options}
        save={saveSession.bind(null, null)}
        initial={initial}
        submitLabel="Save session"
        cancelHref={source ? `/history/${source.id}` : "/history"}
        skiOwner={owner}
        skiOwnerName={ownerName}
        draftName={`new:${owner ?? "me"}:${source?.id ?? "blank"}`}
      />
    </>
  );
}

/**
 * The expert's way in: the itemised form, set to now and the venue Today
 * showed, with the forecast saved alongside. Each one is new: there is no
 * "Use an earlier session" list here. A past session's own "Use this wax
 * today" still opens this form copied from it (?from=).
 */
async function Record({
  options,
  initial,
  source,
  venue,
  skierName,
  expert,
  owner,
  ownerName,
  when,
  past,
}: {
  options: FormOptions;
  initial: SessionInitial | undefined;
  source: { id: string } | null;
  venue: (VenueRow & { latitude: number; longitude: number }) | null;
  me: string;
  skierName: string | null;
  expert: boolean;
  /** Whose skis the form lists. */
  owner: string | null;
  ownerName: string;
  /** The "When did you ski?" choice. */
  when: ReactNode;
  /** A day recorded afterwards, and morning or afternoon; null for today. */
  past: { day: string; part: Part; tz: string } | null;
}) {
  // For the moment the form opens on, as the forecast saved with it will be:
  // now, or the past day's morning or afternoon at the venue.
  const forecast = venue
    ? await forecastFor(venue, past ? { date: past.day, time: PARTS[past.part], hours: 2 } : { at: new Date().toISOString(), hours: 2 })
    : null;
  const at = past ? (forecast?.window?.startIso ?? localToIso(past.day, PARTS[past.part], past.tz)) : new Date().toISOString();

  // A copy keeps its skis, layers and finish, but is for now and here.
  const start: SessionInitial | undefined = initial
    ? {
        ...initial,
        occurred_at: at,
        venue_id: venue?.id ?? initial.venue_id,
      }
    : venue
      ? { ...blankAt(venue.id), occurred_at: at }
      : past
        ? { ...blankAt(null), occurred_at: at }
        : undefined;

  return (
    <>
      <div>
        <BackLink fallback="/">{source ? "✕ Cancel" : undefined}</BackLink>
        <h1 className="text-2xl font-bold">{skierName ? `Record a wax job for ${skierName}` : "Record a wax job"}</h1>
        <p className="text-sm text-muted">
          {source
            ? "Copied from an earlier session. Change anything before saving."
            : past
              ? `Enter the waxes you skied on ${dayLabel(past.day)}. After Save you rate it. Add the snow you found under Actual Conditions on the day.`
              : "Enter the waxes you applied. Rate the job after skiing. The app doesn't suggest waxes here."}
        </p>
      </div>
      {/* Under the title and its note: who this wax job is for, then the day. Not on a copy, whose skier cannot change. */}
      {!source && <SkierBanner />}
      {when}
      <Link href="/history/new?record=1&later=1" className="-mt-2 inline-flex min-h-11 items-center self-start text-sm text-link underline">
        Not skiing on it today? Wax for a future ski
      </Link>
      {/* An expert sees the setting, and where to change it. A guided waxer
          sees nothing here: this form is for waxing already done, so pointing
          at suggestions (once "Or Start a new wax session…") came too late. */}
      {expert && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span className="inline-flex items-center rounded-full border border-line bg-surface px-3 py-1 font-semibold">Expert mode</span>
          <Link href="/account" className="inline-flex min-h-11 items-center text-link underline">
            Change in Account
          </Link>
        </p>
      )}

      <RecordForm
        options={options}
        save={saveSession.bind(null, null)}
        initial={start}
        window={forecast?.window ?? null}
        error={forecast?.error ?? null}
        deviceUrl={forecast?.deviceUrl}
        skiOwner={owner}
        skiOwnerName={ownerName}
        // A past day keeps its own draft, so today's half-done job is not mixed into it.
        draftName={`record:${owner ?? "me"}:${source?.id ?? "blank"}${past ? `:${past.day}:${past.part}` : ""}`}
        extraHidden={past ? { past: "1" } : undefined}
        // A new skier, day or part: the form starts again from it.
        key={`${owner ?? "me"}|${past ? `${past.day}|${past.part}` : "today"}`}
      />
    </>
  );
}

/** A fresh session for now at a venue (none for a job not skied yet), nothing else chosen. */
function blankAt(venueId: string | null): SessionInitial {
  return {
    occurred_at: new Date().toISOString(),
    status: "planned",
    technique: "",
    ski_id: null,
    mode: "recreational",
    venue_id: venueId,
    event_name: null,
    event_distance_km: null,
    event_result: null,
    finish_notes: null,
    finish_tags: [],
    glide_rating: null,
    grip_rating: null,
    durability_rating: null,
    durability_km: null,
    durability_hours: null,
    kick_feel: null,
    notes: null,
    actual: null,
    layers: [],
  };
}

// A picked choice is filled with the accent, as on the rating card.
const choice = "flex min-h-12 flex-1 items-center justify-center rounded-lg border px-2 text-sm font-semibold";
const picked = "border-accent bg-accent text-on-accent";
const unpicked = "border-line bg-surface active:bg-tile";

/**
 * "When did you ski?" on Record a wax job (the owner's chosen drawing, 10
 * December 2026): Today (the default, as before), Yesterday, or Earlier… for
 * a day up to PAST_DAYS back, and for a past day morning or afternoon. Each
 * choice changes the address, so the page draws that day's weather.
 */
function WhenSkied({ today, past, part }: { today: string; past: string | null; part: Part }) {
  const days = pastDays(today);
  const [yesterday, beforeThat] = days;
  const earlier = past !== null && past !== yesterday;
  const dayHref = (d: string | null) => (d ? `/history/new?record=1&day=${d}&part=${part}` : "/history/new?record=1");
  const href = (p: Part) => `/history/new?record=1&day=${past}&part=${p}`;
  const options: { label: string; href: string; on: boolean }[] = [
    { label: "Today", href: dayHref(null), on: past === null },
    { label: "Yesterday", href: dayHref(yesterday), on: past === yesterday },
    { label: "Earlier…", href: dayHref(earlier ? past : beforeThat), on: earlier },
  ];
  return (
    <section aria-labelledby="when-h" className="flex flex-col gap-2">
      <h2 id="when-h" className="text-xl font-semibold">
        When did you ski?
      </h2>
      <div className="flex gap-2">
        {options.map((o) => (
          <Link key={o.label} href={o.href} replace scroll={false} aria-current={o.on ? "true" : undefined} className={`${choice} ${o.on ? picked : unpicked}`}>
            {o.label}
          </Link>
        ))}
      </div>
      {earlier && (
        <NavSelect label="Which day" name="day" value={past} options={days.slice(1).map((d) => ({ value: d, label: dayLabel(d) }))} />
      )}
      {past ? (
        <>
          <div className="flex gap-2">
            {(Object.keys(PARTS) as Part[]).map((p) => (
              <Link
                key={p}
                href={href(p)}
                replace
                scroll={false}
                aria-current={p === part ? "true" : undefined}
                className={`${choice} ${p === part ? picked : unpicked}`}
              >
                {PART_LABELS[p]}
              </Link>
            ))}
          </div>
          <p className="text-sm text-muted">A past day needs no conditions from Today. Save marks it waxed and done, then opens How did it go?</p>
        </>
      ) : (
        <p className="text-sm text-muted">Skied earlier and didn&apos;t record it? Pick the day, up to {PAST_DAYS} days back.</p>
      )}
    </section>
  );
}
