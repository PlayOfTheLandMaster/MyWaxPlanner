import { Suspense } from "react";
import { weatherHeading } from "@/lib/weather/label";
import { RATING_COLUMNS, ratedLine, type LabelRating } from "@/lib/labels/rating";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loadSkierContext, shownIn } from "@/lib/skiers/current";
import { isExpert } from "@/lib/profile/style";
import { currentUser } from "@/lib/auth/current-user";
import { readerTimeZone } from "@/lib/reader-zone";
import { dayIn } from "@/lib/venues/today";
import { loadCarryRefusal } from "@/lib/history/carry-check";
import { loadSession, type Conditions, type SessionLayer, type SessionPlan } from "@/lib/history/load";
import { HUMIDITY_LABELS, LAYER_ROLE_LABELS, SNOW_TYPE_LABELS, rangeBeside } from "@/lib/catalogue/labels";
import { TECHNIQUE_LABELS } from "@/lib/skis/input";
import {
  KICK_FEEL_LABELS,
  METHOD_LABELS,
  MODE_LABELS,
  RATING_WORDS,
  SKY_LABELS,
  TRACK_LABELS,
  DEBRIS_LABELS,
  TRACKS,
  ZONE_LABELS,
  GLIDE_TRACK_LABELS,
  GRIP_TRACK_LABELS,
} from "@/lib/history/vocab";
import { STAGES, stageOf, type Stage } from "@/lib/history/stage";
import { LocalTime } from "@/components/local-time";
import { BackLink } from "@/components/nav-trail";
import { Photos } from "@/app/(app)/history/[id]/photos";
import { RateForm } from "./rate-form";
import type { SnowInitial } from "@/components/snow-check-form";
import { HUMIDITY_BANDS, SNOW_TYPES } from "@/lib/catalogue/vocab";
import { carryOver, deleteSession, rateSession, undoPick } from "@/app/(app)/history/actions";
import { undoable } from "@/lib/history/carry";
import { WaxChecklist } from "./wax-checklist";
import { comparePlan, type LayerComparison } from "@/lib/history/plan-compare";
import { AwaitingCard } from "./awaiting-card";
import { FeedbackCard } from "./feedback-card";
import { LabelCard } from "./label-card";
import { findLabel } from "@/lib/labels/find";
import { ConfirmDelete } from "@/components/confirm-delete";
import { temp } from "@/lib/history/share";
import { loadShop } from "@/lib/shop/load";
import { ShopNumbers } from "./shop-numbers";
import { StravaCard } from "./strava-card";
import { formatPace } from "@/lib/history/pace";
import { TinBand, TIN_BG } from "@/components/weather-fold";
import { panel } from "@/components/fold";
import { MakerSteps } from "@/components/maker-steps";
import { tinForRange } from "@/lib/weather/tin";
import { changeLayer, finishWaxing, markDone, unfinishWaxing, unmarkDone } from "@/app/(app)/session/actions";
import { btnSecondaryLink, mainBtn, stickyBar, textBox } from "@/components/ui";

// One page for a waxing session, from plan to rating: Plan → Wax → Ski → Rate.
// The Session tab opens it while a session is under way (/session/[id]) and
// History opens the same page to look back (/history/[id]); only the way back
// differs. What it leads with follows the stage (stageOf).

const card = "flex flex-col gap-3 rounded-xl border border-line bg-surface p-4";
const t = (n: number | null) => (n === null ? null : `${n > 0 ? "+" : ""}${n}`.replace("-", "−"));
const FIT_LABELS: Record<string, string> = { great: "Great fit", good: "Good fit", workable: "Workable" };

function conditionsLines(c: Conditions): string[] {
  return [
    c.snow_temp_c !== null ? `Snow ${t(c.snow_temp_c)} °C${c.snow_temp_estimated ? " (estimated)" : ""}` : null,
    c.air_temp_c !== null ? `Air ${t(c.air_temp_c)} °C` : null,
    c.air_rh_pct !== null ? `Air humidity ${c.air_rh_pct} %` : null,
    c.snow_humidity_band ? `Snow ${HUMIDITY_LABELS[c.snow_humidity_band as keyof typeof HUMIDITY_LABELS].toLowerCase()}` : null,
    c.snow_type ? SNOW_TYPE_LABELS[c.snow_type as keyof typeof SNOW_TYPE_LABELS] : null,
    c.new_snow_cm !== null ? `${c.new_snow_cm} cm new snow` : null,
    c.sky ? SKY_LABELS[c.sky as keyof typeof SKY_LABELS] : null,
    c.wind_kmh !== null ? `Wind ${c.wind_kmh} km/h` : null,
    c.debris ? (c.debris === "none" ? "No debris" : `Debris: ${DEBRIS_LABELS[c.debris as keyof typeof DEBRIS_LABELS].toLowerCase()}`) : null,
    c.track ? `Track ${TRACK_LABELS[c.track as keyof typeof TRACK_LABELS].toLowerCase()}` : null,
  ].filter((x): x is string => x !== null);
}

export async function SessionView({
  id,
  saved,
  from,
}: {
  id: string;
  saved: string | undefined;
  /** Where the page was opened from, for the way back. */
  from: "session" | "history";
}) {
  const supabase = await createClient();
  const [s, user, who, shop] = await Promise.all([loadSession(supabase, id), currentUser(), loadSkierContext(), loadShop()]);
  // An expert records their own waxes: no step-by-step list.
  const expert = isExpert(who.style);
  if (!s || !user) notFound();

  const photoUrls = s.photos.length
    ? ((await supabase.storage.from("session-photos").createSignedUrls(s.photos.map((p) => p.storage_path), 3600)).data ?? [])
    : [];
  const urlFor = new Map(photoUrls.map((u) => [u.path, u.signedUrl]));

  // What the customer said, by scanning the label.
  const customer = shop
    ? (((await supabase.from("label_ratings").select(RATING_COLUMNS).eq("session_id", id).maybeSingle()).data as LabelRating | null) ?? null)
    : null;
  // A shop's wax job is finished once waxed (the owner's rule): the skiing and the rating are the customer's.
  const stage = shop && s.waxed_at ? "done" : stageOf(s, new Date());
  // Taken in, not waxed yet: Save for later. Its form is the only thing to do with it.
  if (shop && s.awaiting_ski && !s.waxed_at) return <UnfinishedJob id={s.id} title={[shownIn(who, s.skier_id, s.skier?.name), s.ski?.name].filter(Boolean).join(" · ")} />;
  // A session from the reader's today has no later day to carry on to yet.
  const tz = await readerTimeZone();
  const todayDay = dayIn(new Date(), tz);
  const fromToday = dayIn(new Date(s.occurred_at), tz) === todayDay;
  // Skied on this wax again: not once the pair was re-waxed after this wax
  // job, nor when it already has a session today (the owner made a Day 2 of
  // a 29 November wax beside today's Day 3 of the 4 December one).
  const carry =
    stage === "done" && !shop && s.layers.length > 0 && !fromToday
      ? await loadCarryRefusal(supabase, s, (iso) => dayIn(new Date(iso), tz) === todayDay)
      : null;
  const planned = stage !== "done";
  const classic = s.technique === "classic";
  const steps = s.plan?.steps ?? [];
  // Once skiing has started (or it is time to rate), the waxing is over: the
  // steps stay as a record, but nothing invites waxing again.
  const waxing = stage === "wax";
  const tint = stage === "rate" ? "bg-done border-l-done-edge" : "bg-active border-l-active-edge";
  const compare = comparePlan(s.plan?.picks ?? [], s.layers);

  // The waxes in the box, for swapping a layer while the session is under way.
  const box: BoxWax[] = [];
  if (planned) {
    const { data } = await supabase
      .from("user_products")
      .select("id, product:products!inner (name, category_group, published_temp_min_c, published_temp_max_c, temp_min_c, temp_max_c, brand:brands (name))")
      .neq("amount_left", "empty");
    for (const r of data ?? []) {
      const p = r.product as unknown as { name: string; category_group: string; brand: { name: string } | null } & Parameters<typeof rangeBeside>[0];
      box.push({ id: r.id as string, group: p.category_group, name: [p.brand ? `${p.brand.name} ${p.name}` : p.name, rangeBeside(p)].filter(Boolean).join(" · ") });
    }
    box.sort((a, b) => a.name.localeCompare(b.name));
  }

  const rateForm = (
    <RateForm
      classic={classic}
      hasLayers={s.layers.length > 0}
      askSnow={s.forecast !== null && s.actual === null}
      initialNotes={s.notes}
      initialStrava={{ url: s.strava_url, km: s.durability_km, hours: s.durability_hours, pace: s.pace_s_per_km }}
      snowInitial={snowStart(s.forecast)}
      weatherInitial={{ air_temp_c: s.forecast?.air_temp_c ?? null, wind_kmh: s.forecast?.wind_kmh ?? null }}
      layers={s.layers.map((l) => ({
        id: l.id,
        zone: l.zone,
        name: l.product ? [l.product.brand?.name, l.product.name].filter(Boolean).join(" ") : (l.custom_product ?? "Unnamed wax"),
      }))}
      box={box}
      save={rateSession.bind(null, id)}
    />
  );

  const skierName = shownIn(who, s.skier_id, s.skier?.name);
  const labelCard = <LabelCard supabase={supabase} sessionId={s.id} userId={user.id} skierId={s.skier_id} skierName={skierName ?? who.me} printed={saved === "labelled"} />;
  // A shop's own wax job says its numbers in the header: they are changed on Edit and on the customer's page, so it has no card for them.
  const shopsOwn = shop?.org && s.awaiting_ski ? shop.org.id : null;
  const place = shopsOwn && s.skier_id ? await supabase.from("skier_organizations").select("customer_id").eq("organization_id", shopsOwn).eq("skier_id", s.skier_id).maybeSingle() : null;
  const customerId = place?.data?.customer_id as string | null | undefined;
  const numbers = shopsOwn ? [customerId && `Customer ID ${customerId}`, s.transaction_no && `Transaction ${s.transaction_no}`].filter(Boolean).join(" · ") : "";

  const doneLine = s.done_at ? (
    <form action={unmarkDone.bind(null, s.id)} className="flex items-center justify-between gap-3 text-sm">
      <span>
        Marked done <LocalTime iso={s.done_at} />. Rate it when you&apos;re ready.
      </span>
      <button type="submit" className="min-h-11 px-2 text-link underline">
        Undo
      </button>
    </form>
  ) : null;

  return (
    <>
      {/* Picked on Record a ski on previously waxed skis and still untouched: the
          back arrow undoes the pick and returns to the list, so a wrong pair is
          not left with a session (the owner's call; it was a separate "Undo and
          pick again" button). Otherwise the ordinary way back. */}
      {saved === "picked" && undoable(s) && s.photos.length === 0 ? (
        <form action={undoPick.bind(null, s.id)} className="self-start">
          <button type="submit" className="inline-flex min-h-11 items-center text-sm text-link underline">
            ← Back
          </button>
        </form>
      ) : (
        <BackLink
          fallback={from === "history" ? "/history" : "/plan"}
          fallbackLabel={from === "history" ? "History" : "My Sessions"}
          className="inline-flex min-h-11 items-center self-start text-sm text-link underline"
        />
      )}

      {saved && saved !== "picked" && (
        <p role="status" className="rounded-lg border border-accent bg-tile p-3 text-sm">
          {saved === "shop"
            ? `Wax job saved.${shop?.labels ? " Print the label and you're done." : " You're done."}`
            : saved === "labelled"
            ? "Wax job saved. These skis have their label already, so you're done."
            : saved === "plan"
            ? "Plan saved. Wax with the steps below; after skiing, rate it here."
            : saved === "rated"
              ? "Thanks — your ratings are saved."
              : saved === "waxed"
                ? "Waxed and ready. After skiing, rate it here."
                : saved === "done"
                  ? "Done. Rate it below now, or later from the Sessions tab."
                  : "Session saved."}
        </p>
      )}

      {/* Coloured as on Today: blue while waxing or skiing, green once skied and
          waiting for its rating; a rated session stays plain. One background
          class only (see CLAUDE.md, Tailwind). */}
      <div className={planned ? `flex flex-col gap-3 rounded-xl border border-l-8 border-line p-4 ${tint}` : ""}>
        <div>
          <p className="text-sm text-muted">
            {/* What is happening now, in the owner's redesign's words. */}
            {shop && stage === "done"
              ? "Waxed "
              : s.awaiting_ski
              ? "Not skied yet · waxed "
              : stage === "rate"
                ? "Skied · "
                : stage === "ski"
                  ? "Out skiing · "
                  : planned
                    ? "Waxing now · "
                    : ""}
            <LocalTime iso={(shop && s.waxed_at) || s.occurred_at} />
          </p>
          <h1 className="text-2xl font-bold">
            {/* Not skied yet: no venue, so the pair names it. */}
            {(shop && skierName) || (s.event_name ?? s.venue?.name ?? (s.awaiting_ski ? s.ski?.name : null) ?? `${TECHNIQUE_LABELS[s.technique]} session`)}
          </h1>
          {numbers && <p className="text-sm wrap-anywhere text-muted">{numbers}</p>}
          {s.carry_day && (
            // A later day on an earlier wax job, not re-waxed (the owner's idea).
            <p className="text-sm">
              Day {s.carry_day} on this wax job, not re-waxed ·{" "}
              {s.carried_from ? (
                <Link href={`/session/${s.carried_from}`} className="text-link underline">
                  the wax job
                </Link>
              ) : (
                "the original wax job was deleted"
              )}
            </p>
          )}
          <p className="text-muted">
            {[s.skier && !shop ? `${s.skier.name}'s skis` : null, TECHNIQUE_LABELS[s.technique], MODE_LABELS[s.mode], s.ski?.name, s.event_name ? s.venue?.name : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {(s.expected_temp_c !== null || s.hot_box) && (
            <p>{[s.expected_temp_c !== null ? `For about ${temp(Number(s.expected_temp_c))}` : null, s.hot_box ? "Hot Box" : null].filter(Boolean).join(" · ")}</p>
          )}
          {s.waxed_by && <p className="text-sm text-muted">Waxed by {s.waxed_by}</p>}
          {s.mode === "race" && (s.event_distance_km || s.event_result) && (
            <p className="text-sm">{[s.event_distance_km ? `${s.event_distance_km} km` : null, s.event_result].filter(Boolean).join(" · ")}</p>
          )}
        </div>
        {planned && <StageStrip stage={stage} />}
        {/* Rating: the session's status sits inside its header card (the redesign). */}
        {stage === "rate" && s.done_at && <div className="border-t border-line pt-1">{doneLine}</div>}
      </div>

      {/* Waxing: the conditions the plan is for, under the header (the redesign),
          with the wax-tin band, so the waxer sees why these waxes. */}
      {stage === "wax" && (s.forecast ?? s.actual)?.air_temp_c != null && (
        <ConditionsFold c={(s.forecast ?? s.actual)!} heading={s.forecast ? weatherHeading(s.occurred_at, new Date()) : "What you recorded on the day"} />
      )}

      {/* When the skis were waxed, with Undo, just above I'm Done Skiing (the
          owner's call). Not on a later day (carry_day): nothing was waxed that
          day, and its waxed_at is only when the day was made (the owner's
          point); the header already says "not re-waxed". */}
      {/* Waxed, not skied on yet: the waxing date and Skied today, in
          place of Waxed … Undo and I'm Done Skiing until it has a day. */}
      {planned && s.awaiting_ski && s.waxed_at && (
        <Suspense fallback={null}>
          <AwaitingCard sessionId={s.id} waxedAt={s.waxed_at} />
        </Suspense>
      )}
      {planned && !s.awaiting_ski && stage !== "rate" && !s.carry_day && s.waxed_at && (
        <form action={unfinishWaxing.bind(null, s.id)} className="flex items-center justify-between gap-3 text-sm">
          <span>
            Waxed <LocalTime iso={s.waxed_at} />
          </span>
          <button type="submit" className="min-h-11 px-2 text-link underline">
            Undo
          </button>
        </form>
      )}
      {/* "I'm Done Skiing": skied, rating later. Right under the header card
          (the owner's call), where the eye lands on opening a session being skied. Offered only at Ski, so
          there is one "done" button at a time and its name says which
          step it finishes; while waxing it would read as a second "Done
          waxing". A coach with a dozen pairs uses Done Skiing on the
          Session tab's list instead. */}
      {!planned ? null : s.done_at ? (
        stage === "rate" ? null : doneLine
      ) : stage === "ski" && !s.awaiting_ski ? (
        <form action={markDone.bind(null, s.id, "session")} className={card}>
          <h2>Back from skiing?</h2>
          <p className="text-muted">Mark it done, then rate it here. If you&apos;d rather rate it later, it waits on the Sessions tab.</p>
          <button
            type="submit"
            className={mainBtn}
          >
            I&apos;m Done Skiing
          </button>
        </form>
      ) : null}
      {/* Skiing: one quiet line per zone saying what is on the skis (the
          redesign), so nobody opens History to check. The folds stay off. */}
      {stage === "ski" && s.layers.length > 0 && <OnTheSkis layers={s.layers} />}


      {/* A shop's next step is the label, then the next customer. */}
      {shop && stage === "done" && !s.carry_day && s.layers.length > 0 && labelCard}

      {/* The two ways on from a finished session, worded by the one difference
          the owner found unclear: re-waxing or not. A line under each says what
          happens. */}
      {stage === "done" && s.layers.length > 0 && (
        <div className="flex flex-col gap-1">
          <Link
            href={`/history/new?record=1&from=${s.id}`}
            className={shop ? btnSecondaryLink : "flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 font-semibold text-on-accent active:opacity-70"}
          >
            Wax the same way again
          </Link>
          <p className="text-center text-sm text-muted">{shop ? "For the next customer, with these waxes. You can change them." : "Starts a new wax job with these waxes, to adjust and save."}</p>
        </div>
      )}
      {/* Below Wax the same way again: the owner's order, 30 December 2026. */}
      {shop && stage === "done" && (
        <Link href="/history/new?record=1" className={saved === "labelled" || (saved === "shop" && !shop.labels) ? mainBtn : `${btnSecondaryLink} w-full`}>
          Record the next wax job
        </Link>
      )}
      {/* Skied on it again on a later day without re-waxing: a new session for
          today, with today's conditions and its own rating (the owner's idea).
          Not on a session from today: there is no later day yet. */}
      {stage === "done" && s.layers.length > 0 && !fromToday && carry?.reason === "today" && (
        <Link
          href={`/session/${carry.sessionId}`}
          className="flex min-h-11 items-center justify-center rounded-lg border border-accent px-4 font-semibold text-link active:bg-tile"
        >
          These skis already have a session today: open it
        </Link>
      )}
      {stage === "done" && !shop && s.layers.length > 0 && !fromToday && !carry && (
        <form action={carryOver.bind(null, s.id, "session")} className="flex flex-col gap-1">
          <button
            type="submit"
            className="flex min-h-11 w-full items-center justify-center rounded-lg border border-accent px-4 font-semibold text-link active:bg-tile"
          >
            Skied on this wax again, not re-waxed
          </button>
          <p className="text-center text-sm text-muted">Rate today on the same wax, with today&apos;s conditions.</p>
        </form>
      )}

      {/* Not for a shop: the summary names no customer, and the label's page is what it hands over. */}
      {stage === "done" && !shop && (
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/session/${s.id}/share`}
            className={btnSecondaryLink}
          >
            <span aria-hidden>↗</span> Share a summary
          </Link>
          {s.layers.length > 0 && (
            <Link
              href={`/session/${s.id}/copy`}
              className={btnSecondaryLink}
            >
              <span aria-hidden>⧉</span> Copy to other skis
            </Link>
          )}
        </div>
      )}

      {/* Skier feedback by link (Part 3): once the skis have been out, for one of
          the account's skiers (never the account holder's own skis). */}
      {s.skier_id && !shop && s.waxed_at && !s.awaiting_ski && stage !== "wax" && (
        <FeedbackCard supabase={supabase} sessionId={s.id} skierId={s.skier_id} timeZone={tz} />
      )}

      {/* The shop's label for these skis, once waxed. Not on a later day: the
          label is the waxing's. The card draws nothing for an account not allowed labels. */}
      {!shop && s.waxed_at && !s.carry_day && s.layers.length > 0 && stage !== "wax" && labelCard}
      {/* From the start, as the paperwork comes in with the skis. */}
      {!shopsOwn && !s.carry_day && <ShopNumbers supabase={supabase} sessionId={s.id} userId={user.id} skierId={s.skier_id} skierName={skierName ?? who.me} />}

      {/* While skiing and rating, the waxes, Glide Finish and forecast folds are
          not shown (the owner's call): they only took room, and History has them
          once rated. While waxing they are the work in hand. */}
      {planned ? (
        <>
          {stage === "wax" && (
            // One panel, a row per layer with its tin colour (the redesign);
            // each layer can still be swapped or skipped while waxing.
            <section aria-labelledby="plan-h" className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-3">
                {/* A recorded wax job has no plan: these are the waxes already on the skis. */}
                <h2 id="plan-h" className="text-xl">
                  {expert || !s.plan ? "Your waxes" : "The plan"}
                </h2>
                {s.layers.length > 0 && (
                  <span className="text-sm text-muted">
                    {s.layers.length} {s.layers.length === 1 ? "layer" : "layers"} to apply
                  </span>
                )}
              </div>
              <div className={panel}>
                <Layers layers={s.layers} plan={s.plan} compare={compare} change={{ sessionId: s.id, box }} />
              </div>
            </section>
          )}

          {/* The step-by-step list, folded by default. An expert has none.
              (Wax-along, a step per screen, was removed: the owner found this list enough.) */}
          {/* Gone once rating: the waxing is long done, and the page leads to How did it go?. */}
          {/* Only while waxing: once waxed (Ski, Rate, or a later day on the
              same wax) the checklist is done and only took room (the owner's call). */}
          {/* Open, with a bar and the next step marked (the redesign). */}
          {!expert && steps.length > 0 && waxing && <WaxChecklist sessionId={s.id} steps={steps} initialDone={s.wax_steps_done} />}
          {/* Outside the fold: it is what moves the session on to Ski (and offers Done). */}
          {/* Waxed … Undo is above I'm Done Skiing, under the header card. */}
          {/* I'm Done Waxing is further down, held above the tab bar while scrolling. */}


          {/* No "Back already? Rate it" fold here (the owner's call): it repeated
              the rating that I'm Done Skiing leads to. Rating is the Rate stage. */}
        </>
      ) : (
        <>
          {/* A shop is asked for no rating, so it sees one only once there is one. */}
          {(!shop || s.glide_rating !== null || s.grip_rating !== null || s.durability_rating !== null || s.notes) && (
          <section className={card} aria-labelledby="how">
            <h2 id="how" className="font-semibold">
              How it went
            </h2>
            <dl className="grid grid-cols-3 gap-2 text-center">
              {(
                [
                  ["Glide", s.glide_rating],
                  ["Grip", classic ? s.grip_rating : null],
                  ["Lasted", s.durability_rating],
                ] as const
              ).map(([name, r]) =>
                r === null && (name === "Grip" || shop) ? null : (
                  <div key={name} className="rounded-lg bg-tile p-2">
                    <dt className="text-xs text-muted">{name}</dt>
                    <dd className="text-lg font-semibold">{r ?? "–"}</dd>
                    <dd className="text-xs text-muted">{r ? RATING_WORDS[r] : "Not rated"}</dd>
                  </div>
                ),
              )}
            </dl>
            {customer && (
              <>
                <p className="text-sm">{ratedLine(customer)}</p>
                {customer.comment && <p className="whitespace-pre-line wrap-anywhere">“{customer.comment}”</p>}
              </>
            )}
            {s.kick_feel && <p className="text-sm">Kick: {KICK_FEEL_LABELS[s.kick_feel]}</p>}
            {/* In the track or out of it (the owner's request), when answered. */}
            {(s.glide_track || (classic && s.grip_track)) && (
              <p className="text-sm">
                {[s.glide_track ? `Glide: ${GLIDE_TRACK_LABELS[s.glide_track].toLowerCase()}` : null, classic && s.grip_track ? `Grip: ${GRIP_TRACK_LABELS[s.grip_track].toLowerCase()}` : null]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
            {(s.durability_km || s.durability_hours) && (
              <p className="text-sm">
                Lasted {[s.durability_km ? `${s.durability_km} km` : null, s.durability_hours ? `${s.durability_hours} h` : null].filter(Boolean).join(" / ")}
              </p>
            )}
            {formatPace(s.pace_s_per_km) && <p className="text-sm">Pace {formatPace(s.pace_s_per_km)}</p>}
            {s.notes && <p className="whitespace-pre-line text-sm">{s.notes}</p>}
          </section>
          )}

          {/* The activity in Strava: a button, and a fold to add or change the link (the owner's request). */}
          {!shop && <StravaCard sessionId={s.id} link={s.strava_url} />}

          {/* Rated: folded to one line, so How it went leads. */}
          {s.layers.length > 0 && (
            <details open={shop !== null} className="rounded-xl border border-line bg-surface">
              <summary className="flex min-h-11 cursor-pointer items-center px-4 font-semibold">
                Waxes - {s.layers.length} {s.layers.length === 1 ? "layer" : "layers"} applied
              </summary>
              <div className="border-t border-line">
                <Layers layers={s.layers} plan={s.plan} compare={compare} change={null} />
              </div>
            </details>
          )}
        </>
      )}

      {/* A plan's steps are shown as the checklist above; anything else written as finish notes is shown here. */}
      {stage !== "rate" && stage !== "ski" && (s.finish_tags.length > 0 || (s.finish_notes && !(planned && steps.length > 0))) && (
        // Always folded at first, under way or rated (the owner's call): one line until opened.
        <details className="rounded-xl border border-line bg-surface">
          <summary className="flex min-h-11 cursor-pointer items-center px-4 font-semibold">Glide Finish</summary>
          <div className="flex flex-col gap-2 px-4 pb-4">
            {s.finish_tags.length > 0 && <p className="text-sm">{s.finish_tags.join(" → ")}</p>}
            {s.finish_notes && !(planned && steps.length > 0) && <p className="whitespace-pre-line text-sm text-muted">{s.finish_notes}</p>}
          </div>
        </details>
      )}

      {/* Folded to one line: the forecast's snow and air temperatures; opens on
          the full forecast and, beside it, what was recorded on the day. */}
      {stage === "done" && (s.actual || s.forecast) && (
        <details className="rounded-xl border border-line bg-surface">
          <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-4 py-2">
            <span className="font-semibold">{s.forecast ? weatherHeading(s.occurred_at, new Date()) : "What you recorded on the day"}</span>
            <span className="min-w-0 truncate text-sm text-muted">
              {conditionsLines((s.forecast ?? s.actual)!)
                .slice(0, 2)
                .map((x) => `· ${x}`)
                .join(" ")}
            </span>
          </summary>
          <section className="grid gap-3 px-4 pb-4 sm:grid-cols-2">
            {s.forecast && (
              <div>
                {s.actual && <h2 className="font-semibold">{weatherHeading(s.occurred_at, new Date())}</h2>}
                <ul className="text-sm">
                  {conditionsLines(s.forecast).map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            )}
            {s.actual && (
              <div>
                {s.forecast && <h2 className="font-semibold">What you recorded on the day</h2>}
                <ul className="text-sm">
                  {conditionsLines(s.actual).map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </details>
      )}

      {/* A coach waxing a squad the same way: one session, copied to each pair.
          Here while the session is under way, below the forecast fold (the owner's call); once rated it sits beside Share a summary.
          Only while waxing (the owner's call): not at Ski or Rate. */}
      {s.layers.length > 0 && stage === "wax" && (
        <div className="self-start">
        <Link
          href={`/session/${s.id}/copy`}
          className={btnSecondaryLink}
        >
          <span aria-hidden>⧉</span> Copy to other skis
        </Link>
        </div>
      )}

      {/* The page's main button while waxing (the owner's call), held just
          above the tab bar while the plan and the steps scroll (the redesign).
          Sticky, not fixed: it settles in its place at the end of the page. */}
      {stage === "wax" && !s.waxed_at && (
        <form
          action={finishWaxing.bind(null, s.id)}
          className={stickyBar}
        >
          <button
            type="submit"
            className={mainBtn}
          >
            I&apos;m Done Waxing
          </button>
        </form>
      )}

      <Photos
        sessionId={s.id}
        userId={user.id}
        photos={s.photos.map((p) => ({ id: p.id, caption: p.caption, url: urlFor.get(p.storage_path) ?? null }))}
      />

      {/* Rating reads top to bottom: the photos, then how it went, then one
          Save, the last thing on the page. */}
      {stage === "rate" && (
        <section id="rate" aria-labelledby="rate-h" className="flex scroll-mt-4 flex-col gap-3">
          {rateForm}
        </section>
      )}

      {/* The two ways on from a past session, filled in the accent so they
          stand out from the cards above (the owner's choice). */}
      {/* Edit this record at the foot. Wax the same way again is only on a
          finished session, at the top: on one under way the wax is not yet
          skied, so there is nothing to repeat (the owner's call). */}
      {/* Not for a guided waxer while the session is under way (the owner's
          call): the full form reads as expert mode, and the waxes are fixed once
          waxed; a correction after skiing is I changed something, when rating. */}
      {stage !== "rate" && !(planned && !expert) && (
        <div className="grid gap-2">
          <Link
            href={`/history/${id}/edit`}
            className={shop ? `${btnSecondaryLink} w-full` : "flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 py-2 text-center font-semibold text-on-accent active:opacity-70"}
          >
            {shop ? "Edit this wax job" : "Edit this record"}
          </Link>
        </div>
      )}

      <details className="rounded-lg border border-line bg-surface">
        <summary className="flex min-h-11 cursor-pointer items-center px-4 text-danger">Delete this session</summary>
        {/* A session not rated yet was never in History: deleting it goes back to
            Today, where every session starts (the owner's call); a rated one to History. */}
        <form action={deleteSession.bind(null, id, planned ? "/" : "/history")} className="flex flex-col gap-2 p-3 pt-0">
          <p className="text-sm text-muted">Its layers, conditions and photos are deleted too. This can&apos;t be undone.</p>
          <AlsoLost supabase={supabase} sessionId={id} />
          <button type="submit" className="min-h-11 rounded-lg bg-danger px-4 font-semibold text-on-accent active:opacity-70">
            Yes, delete it
          </button>
        </form>
      </details>
    </>
  );
}

/**
 * What else goes with a wax job: its printed label and the customer's rating, both
 * deleted by the database with it. A failed read warns too: better one line too many than a dead label.
 */
async function AlsoLost({ supabase, sessionId }: { supabase: Awaited<ReturnType<typeof createClient>>; sessionId: string }) {
  const [{ label, newer, failed }, rating] = await Promise.all([
    findLabel(supabase, sessionId),
    supabase.from("label_ratings").select("session_id").eq("session_id", sessionId).maybeSingle(),
  ]);
  const hasLabel = failed || Boolean(label && !label.ski_id);
  const showing = Boolean(label?.ski_id) && !newer;
  const hasRating = Boolean(rating.data || rating.error);
  if (!hasLabel && !showing && !hasRating) return null;
  return (
    <ul className="flex list-disc flex-col gap-1 pl-5 text-sm font-semibold">
      {hasLabel && <li>The label printed for it stops working: a scan says it is not in use.</li>}
      {showing && <li>The label on the skis then shows the wax job before this one. With none, it says it is not in use until they are waxed again.</li>}
      {hasRating && <li>The customer&apos;s rating goes too, and they can&apos;t give it again.</li>}
    </ul>
  );
}

/** A shop's wax job saved for later: straight to its form, or deleted. */
function UnfinishedJob({ id, title }: { id: string; title: string }) {
  return (
    <>
      <BackLink fallback="/plan" fallbackLabel="My Sessions" className="inline-flex min-h-11 items-center self-start text-sm text-link underline" />
      <h1 className="text-2xl font-bold">{title || "Wax job"}</h1>
      <p className={card}>This wax job is not finished yet.</p>
      <Link href={`/history/${id}/edit`} className={mainBtn}>
        Finish this wax job
      </Link>
      <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-2">
        <span className="text-sm text-muted">Not needed after all?</span>
        <ConfirmDelete action={deleteSession.bind(null, id, "/plan")} label="this wax job" />
      </div>
    </>
  );
}

/**
 * Plan ✓ · Wax · Ski · Rate as a thin line in four parts (the redesign; it was
 * four boxes): filled up to the current stage, blue while under way and green
 * at Rate, the session's own colours.
 */
export function StageStrip({ stage }: { stage: Stage }) {
  const at = STAGES.findIndex((x) => x.key === stage);
  const fill = stage === "rate" ? "bg-done-edge" : "bg-active-edge";
  const parts = [{ key: "plan", label: "Plan" }, ...STAGES];
  return (
    <ol aria-label="Where this session is" className="grid grid-cols-4 gap-1.5 text-xs">
      {parts.map((x, i) => {
        // The plan is part 0, always done; the stages follow it.
        const now = i === at + 1;
        const past = i < at + 1;
        return (
          <li key={x.key} aria-current={now ? "step" : undefined} className="flex flex-col gap-1.5">
            <span aria-hidden className={`h-1.5 rounded-full ${past || now ? fill : "bg-line"}`} />
            <span className={now ? "font-bold text-ink" : "text-muted"}>
              {x.label}
              {past ? " ✓" : ""}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * The conditions the plan is for, under the header while waxing (the
 * redesign): the air temperature large over the wax-tin band, the snow beside
 * it; opens on the full list. Always on a solid card, never on the photo.
 */
function ConditionsFold({ c, heading }: { c: Conditions; heading: string }) {
  const air = c.air_temp_c!;
  const snow = [
    c.snow_temp_c !== null ? `Snow ${t(c.snow_temp_c)} °C${c.snow_temp_estimated ? " (estimated)" : ""}` : null,
    c.snow_type ? SNOW_TYPE_LABELS[c.snow_type as keyof typeof SNOW_TYPE_LABELS] : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <details className="rounded-xl border border-line bg-surface">
      <summary className="flex cursor-pointer items-center px-4 py-3 active:bg-tile">
        <span className="flex min-w-0 flex-1 flex-col gap-3">
          <span className="flex items-end justify-between gap-3">
            <span className="font-display whitespace-nowrap text-5xl leading-none font-semibold tabular-nums">
              {t(Math.round(air * 10) / 10)}
              <span className="ml-1 text-xl font-medium text-muted">°C</span>
            </span>
            <span className="min-w-0 text-right text-sm">
              <span className="block font-semibold">{heading}</span>
              {snow && <span className="block text-muted">{snow}</span>}
            </span>
          </span>
          <TinBand c={air} />
        </span>
      </summary>
      <ul className="border-t border-line px-4 py-3 text-sm">
        {conditionsLines(c).map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </details>
  );
}

/** Skiing: what is on the skis, a line per zone, with each zone's first tin colour. */
function OnTheSkis({ layers }: { layers: SessionLayer[] }) {
  const name = (l: SessionLayer) => (l.product ? l.product.name : (l.custom_product ?? "Unnamed wax"));
  return (
    <section aria-labelledby="on-skis" className="flex flex-col gap-2 px-1">
      <h2 id="on-skis" className="font-sans text-xs font-bold text-muted">
        On the skis
      </h2>
      {(["glide", "grip"] as const).map((zone) => {
        const inZone = layers.filter((l) => l.zone === zone);
        if (inZone.length === 0) return null;
        const tin = inZone.map((l) => (l.product ? tinForRange(l.product) : null)).find(Boolean) ?? null;
        return (
          <p key={zone} className="flex items-center gap-2 text-sm">
            <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${tin ? TIN_BG[tin] : "bg-line"}`} />
            <span>
              {ZONE_LABELS[zone]}: {inZone.map(name).join(", ")}
            </span>
          </p>
        );
      })}
    </section>
  );
}

type BoxWax = { id: string; group: string; name: string };

/**
 * The layers by zone. With a plan, each shows why the app picked it and, when
 * a different wax was used, the planned one beside it; planned layers that
 * were left out are listed as skipped. While the session is under way
 * (`change` given) each layer can be swapped for a wax from the box, or skipped.
 */
function Layers({
  layers,
  plan,
  compare,
  change,
}: {
  layers: SessionLayer[];
  plan: SessionPlan | null;
  compare: LayerComparison;
  change: { sessionId: string; box: BoxWax[] } | null;
}) {
  if (layers.length === 0 && compare.skipped.length === 0) return <p className="p-4 text-sm text-muted">No layers recorded.</p>;
  // Rows with lines between them (the redesign): the zone's name, then a row
  // per layer with its tin colour as a stripe at the left. The caller draws
  // the frame (a panel while waxing, the fold once rated).
  return (
    <div className="divide-y divide-line">
      {(["glide", "grip"] as const).map((zone) => {
        const inZone = layers.filter((l) => l.zone === zone);
        const skipped = compare.skipped.filter((p) => p.zone === zone);
        if (inZone.length === 0 && skipped.length === 0) return null;
        const options = change?.box.filter((b) => b.group === zone) ?? [];
        return (
          <div key={zone}>
            <h3 className="px-4 pt-3 pb-1 text-xs font-bold text-muted">{ZONE_LABELS[zone]}</h3>
            <ol className="divide-y divide-line">
              {inZone.map((l) => {
                const why = plan?.reasons.find((r) => r.zone === zone && r.layer_role === l.layer_role);
                const plannedName = compare.swapped.get(l.id);
                const tin = l.product ? tinForRange(l.product) : null;
                return (
                  <li key={l.id} className="flex gap-3 px-4 py-3 text-sm">
                    {/* The wax's own tin, by the middle of its range; grey when it prints none. */}
                    <span aria-hidden className={`w-2.5 shrink-0 self-stretch rounded-full ${tin ? TIN_BG[tin] : "bg-line"}`} />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-base font-semibold">
                          {l.position}. {l.product ? `${l.product.brand.name} ${l.product.name}` : l.custom_product}
                        </span>
                        {l.product && (l.product.fluoro_status === "low" || l.product.fluoro_status === "high") && (
                          <span className="rounded-full bg-tile px-2 text-xs font-medium text-danger">fluoro</span>
                        )}
                        {!plannedName && why?.fit && (
                          <span className="rounded-full bg-tile px-2 text-xs font-medium">{FIT_LABELS[why.fit] ?? why.fit}</span>
                        )}
                      </p>
                      {plannedName && <p className="text-link">Planned: {plannedName}</p>}
                      <p className="text-muted">
                        {[
                          l.layer_role ? LAYER_ROLE_LABELS[l.layer_role as keyof typeof LAYER_ROLE_LABELS] : null,
                          l.method ? METHOD_LABELS[l.method as keyof typeof METHOD_LABELS] : null,
                          l.method === "iron" && l.iron_temp_c ? `${l.iron_temp_c} °C` : null,
                          l.passes ? `${l.passes} ${zone === "grip" ? "layers" : "passes"}` : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      {!plannedName && why?.reason && <p className="text-muted">Why: {why.reason}</p>}
                      {l.scrape_brush_steps && <p className="text-muted">{l.scrape_brush_steps}</p>}
                      {/* While waxing only: the label on the tin, beside the app's own steps. */}
                      {change && <MakerSteps steps={l.product?.maker_steps} />}
                      {change && (
                        <details>
                          <summary className="flex min-h-11 cursor-pointer items-center text-link">Change</summary>
                          <form action={changeLayer.bind(null, change.sessionId, l.id)} className="flex flex-col gap-2 pb-1">
                            <label className="flex flex-col gap-1 text-sm font-medium">
                              Use instead
                              <select
                                name="wax"
                                defaultValue={l.user_product_id ?? ""}
                                required
                                className={textBox}
                              >
                                <option value="" disabled>
                                  Choose a wax from your box…
                                </option>
                                {options.map((b) => (
                                  <option key={b.id} value={b.id}>
                                    {b.name}
                                  </option>
                                ))}
                                <option value="skip">Skip this layer</option>
                              </select>
                            </label>
                            <button type="submit" className="min-h-11 rounded-lg border border-line px-4 font-semibold active:bg-tile">
                              Save
                            </button>
                          </form>
                        </details>
                      )}
                    </div>
                  </li>
                );
              })}
              {skipped.map((p, i) => (
                <li key={`skipped-${i}`} className="px-4 py-3 text-sm text-muted">
                  Skipped: {p.name} <span className="text-xs">({LAYER_ROLE_LABELS[p.layer_role as keyof typeof LAYER_ROLE_LABELS] ?? p.layer_role})</span>
                </li>
              ))}
            </ol>
          </div>
        );
      })}
    </div>
  );
}

/** The snow questions' starting answers: the forecast's own guesses, else middling ones. */
function snowStart(f: Conditions | null): SnowInitial {
  return {
    snow_temp_c: Math.min(0, f?.snow_temp_c ?? -5),
    snow_humidity_band: oneOf(HUMIDITY_BANDS, f?.snow_humidity_band) ?? "mid",
    snow_type: oneOf(SNOW_TYPES, f?.snow_type) ?? "fine_grained",
    track: oneOf(TRACKS, f?.track),
  };
}

function oneOf<T extends string>(list: readonly T[], v: string | null | undefined): T | null {
  return list.includes(v as T) ? (v as T) : null;
}
