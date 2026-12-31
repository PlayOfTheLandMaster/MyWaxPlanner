"use server";

import { redirectIfRefused } from "@/lib/plans/load";
import type { ForecastWindow } from "@/lib/weather/forecast";
import { readWeatherFix } from "@/lib/history/weather-fix";
import { forecastFor } from "@/lib/weather/window";
import { forecastable, loadVenues } from "@/lib/venues/load";
import { draftFromWindow } from "@/lib/history/record";
import { loadSnowCheck } from "@/lib/snow/load";
import { readSnowForm } from "@/lib/snow/check";
import { redirect } from "next/navigation";
import { keepCustomerRating } from "@/lib/labels/keep-rating";
import { refresh, revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { claimForCurrentSkier } from "@/lib/skiers/current";
import { readSession } from "@/lib/history/input";
import { pairMissing } from "@/lib/skis/owner";
import { carryPayload, nextDay, rootOf, undoable } from "@/lib/history/carry";
import { loadCopy } from "@/app/(app)/session/[id]/copy/load";
import { loadCarryRefusal } from "@/lib/history/carry-check";
import { readerTimeZone } from "@/lib/reader-zone";
import { dayIn } from "@/lib/venues/today";
import { loadTodayVenue } from "@/lib/venues/today-load";
import { recordBlocker } from "@/lib/snow/check";
import { afterRating, readRating } from "@/lib/history/rate";
import { readStravaLink } from "@/lib/history/strava";
import { PACE_UNITS, readHours, readKm, readPace, type PaceUnit } from "@/lib/history/pace";
import { PARTS, PAST_DAYS, dayNumberOn, localToIso, readPart, readPastDay } from "@/lib/history/past-day";

export type SessionFormState = { error?: string; /** A shop's: this Transaction number is another customer's too, so Use it anyway is offered; `later` keeps which button was pressed. */ sameNumber?: string; later?: boolean; /** A shop's: nobody is picked as the tech, so the staff are offered. */ staff?: { id: string; name: string; detail: string }[] };

async function signedIn() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  return { supabase, userId: data.user.id };
}

/** Create (id null) or replace a session, with its conditions and layers, in one transaction. */
export async function saveSession(
  id: string | null,
  _prev: SessionFormState,
  formData: FormData,
): Promise<SessionFormState> {
  const { supabase } = await signedIn();
  const { payload, error } = readSession(formData);
  if (error !== undefined) return { error };
  // The Strava link and pace (the owner's request, 12 December 2026): only
  // when the form asked them (Record a wax job does not), read before
  // anything is saved so a bad one refuses the whole save.
  const asksStrava = formData.has("strava_url");
  const strava = readStravaLink(formData.get("strava_url"));
  if (strava.error !== undefined) return { error: strava.error };
  const paceUnit = (PACE_UNITS as readonly string[]).includes(String(formData.get("pace_unit"))) ? (String(formData.get("pace_unit")) as PaceUnit) : "min_km";
  const pace = readPace(formData.get("pace"), paceUnit);
  if (pace.error !== undefined) return { error: pace.error };

  // A pair is needed when the skier has one of that technique, so the job
  // sits on the pair (Skis chart, History). The form says whose skis it
  // lists; this is a product rule, not a privacy one (RLS limits the skis read).
  if (!payload.session.ski_id) {
    const raw = formData.get("ski_owner");
    const owner = typeof raw === "string" && raw ? raw : null;
    const { data: skis } = await supabase.from("skis").select("skier_id, technique");
    const missing = pairMissing((skis ?? []) as { skier_id: string | null; technique: string }[], owner, String(payload.session.technique), null);
    if (missing) return { error: missing };
  }

  // Record a wax job (record=1) saves the forecast for the date, time and
  // venue the form was saved with, worked out again here rather than taken
  // from the page: the person may have changed any of them since it opened.
  // Outside the forecast's range nothing is saved.
  const recorded = !id && formData.get("record") === "1";
  // Waxed, not skied on yet (the owner's request): the date is the waxing, and
  // there is no venue or forecast until Skied today gives it a day.
  const later = recorded && formData.get("later") === "1";
  // A new wax job with no wax in it records nothing useful (the UX audit, H6):
  // empty layer rows are skipped by readSession, so ask for one here. Edit this
  // record is left alone, so an old record without one can still be changed.
  if (recorded && payload.layers.length === 0) return { error: "Choose at least one wax under What went on the skis." };
  let session: typeof payload.session & { forecast_conditions_id?: string } = later
    ? { ...payload.session, venue_id: null, new_venue_name: null }
    : payload.session;
  if (recorded && !later && payload.session.venue_id) {
    const [{ window: w }, snowCheck] = await Promise.all([
      forecastAt(supabase, String(payload.session.venue_id), String(payload.session.occurred_at)),
      loadSnowCheck(supabase),
    ]);
    if (w) {
      const { data: auth } = await supabase.auth.getUser();
      const { data: row } = await supabase
        .from("conditions")
        .insert({ ...draftFromWindow(w, snowCheck), observed_at: payload.session.occurred_at, user_id: auth.user?.id, source: "forecast" })
        .select("id")
        .single();
      if (row) session = { ...session, forecast_conditions_id: row.id as string };
    }
  }

  const { data, error: saveError } = await supabase.rpc("save_wax_session", {
    p_id: id,
    p_session: session,
    // A future ski has no day yet, so no actual conditions (the form hides them too).
    p_actual: later ? null : payload.actual,
    p_layers: payload.layers,
  });
  if (saveError) {
    if (saveError.code === "P0002") return { error: "That session is no longer in your history." };
    return { error: `Could not save the session: ${saveError.message}` };
  }
  // save_wax_session() knows neither column, so they are written beside it.
  if (asksStrava) {
    const { error: stravaError } = await supabase
      .from("wax_sessions")
      .update({ strava_url: strava.link ?? null, pace_s_per_km: pace.value })
      .eq("id", data as string);
    if (stravaError) return { error: `The session was saved, but not its Strava link or pace: ${stravaError.message}` };
  }
  if (id) await keepCustomerRating(supabase, id);
  // A new session with no skis is for the skier picked on Today.
  if (!id) await claimForCurrentSkier(supabase, data as string);
  revalidatePath("/history");
  // A recorded wax job is already on the skis: it counts as waxed, so the
  // session page offers I'm Done Skiing. It is listed on the Sessions tab,
  // where the person goes next, and rated later on its own page: the Record
  // form asks no rating (the owner's call).
  if (later) {
    await supabase
      .from("wax_sessions")
      .update({ waxed_at: payload.session.occurred_at, awaiting_ski: true })
      .eq("id", data as string);
    revalidatePath("/plan");
    redirect("/plan?saved=later");
  }
  // A day skied earlier, recorded afterwards (the owner's request, 9
  // December 2026): waxed then, and skiing is over, so it opens on How did
  // it go?. Only when the date saved really is before today; a past day
  // changed back to today in the form is an ordinary record.
  if (recorded && formData.get("past") === "1" && payload.session.status === "planned") {
    const tz = await readerTimeZone();
    const at = String(payload.session.occurred_at);
    if (dayIn(new Date(at), tz) < dayIn(new Date(), tz)) {
      await supabase
        .from("wax_sessions")
        .update({ waxed_at: at, done_at: new Date().toISOString() })
        .eq("id", data as string);
      revalidatePath("/plan");
      redirect(`/session/${data as string}`);
    }
  }
  if (recorded && payload.session.status === "planned") {
    await supabase.from("wax_sessions").update({ waxed_at: new Date().toISOString() }).eq("id", data as string);
    revalidatePath("/plan");
    redirect("/plan?saved=recorded");
  }
  // A session still to be rated belongs to the Session tab; a finished one to History.
  const where = payload.session.status === "planned" ? "session" : "history";
  redirect(`/${where}/${data as string}${id ? "" : "?saved=1"}`);
}

/**
 * The short "How did it go?" card. Saves the ratings and notes and marks the
 * session done. "Snow was as forecast" turns the forecast into the session's
 * actual conditions (only when none are recorded yet, so nothing is
 * overwritten). "I changed something" or "the snow was different" leads on to
 * the full form to correct the layers or the conditions.
 */
export async function rateSession(
  id: string,
  _prev: SessionFormState,
  formData: FormData,
): Promise<SessionFormState> {
  const { supabase, userId } = await signedIn();
  const { data: s, error: readError } = await supabase
    .from("wax_sessions")
    .select("id, technique, occurred_at, venue_id, forecast_conditions_id, actual_conditions_id")
    .eq("id", id)
    .maybeSingle();
  if (readError) return { error: `Could not read the session: ${readError.message}` };
  if (!s) return { error: "That session is no longer in your history." };

  const { rating, error } = readRating(formData, s.technique === "classic");
  if (error !== undefined) return { error };
  const strava = readStravaLink(formData.get("strava_url"));
  if (strava.error !== undefined) return { error: strava.error };
  // Typed from the Strava activity: distance and time fill km and hours lasted; pace is Strava's own figure.
  const km = readKm(formData.get("durability_km"));
  if (km.error !== undefined) return { error: km.error };
  const hours = readHours(formData.get("durability_hours"));
  if (hours.error !== undefined) return { error: hours.error };
  const unit = (PACE_UNITS as readonly string[]).includes(String(formData.get("pace_unit"))) ? (String(formData.get("pace_unit")) as PaceUnit) : "min_km";
  const pace = readPace(formData.get("pace"), unit);
  if (pace.error !== undefined) return { error: pace.error };

  let actualId = s.actual_conditions_id as string | null;
  // Different: the snow as the skier found it, from the card's own questions,
  // and the air temperature and wind as they were (each starts at the
  // forecast's figure); the forecast's humidity, new snow and sky kept beside it.
  if (rating.snow === "different" && !actualId) {
    const read = readSnowForm(formData, { day: "", venue_id: "" }, new Date());
    if ("error" in read) return { error: read.error };
    const weather = readWeatherFix(formData);
    if ("error" in weather) return { error: weather.error };
    const { data: f } = s.forecast_conditions_id
      ? await supabase
          .from("conditions")
          .select("venue_id, air_temp_c, air_rh_pct, new_snow_cm, sky, wind_kmh")
          .eq("id", s.forecast_conditions_id)
          .maybeSingle()
      : { data: null };
    const { data: row, error: rowError } = await supabase
      .from("conditions")
      .insert({
        ...(f ?? {}),
        ...weather.fix,
        venue_id: f?.venue_id ?? s.venue_id,
        snow_temp_c: read.check.snow_temp_c,
        snow_temp_estimated: false,
        snow_humidity_band: read.check.snow_humidity_band,
        snow_type: read.check.snow_type,
        track: read.check.track,
        user_id: userId,
        observed_at: s.occurred_at,
        source: "observed",
      })
      .select("id")
      .single();
    if (rowError) return { error: `Could not save the conditions: ${rowError.message}` };
    actualId = row.id as string;
  }
  if (rating.snow === "forecast" && s.forecast_conditions_id && !actualId) {
    const { data: f } = await supabase
      .from("conditions")
      .select("venue_id, air_temp_c, snow_temp_c, snow_temp_estimated, air_rh_pct, snow_humidity_band, snow_type, new_snow_cm, sky, wind_kmh, track")
      .eq("id", s.forecast_conditions_id)
      .maybeSingle();
    if (f) {
      const { data: copy, error: copyError } = await supabase
        .from("conditions")
        .insert({ ...f, user_id: userId, venue_id: f.venue_id ?? s.venue_id, observed_at: s.occurred_at, source: "observed" })
        .select("id")
        .single();
      if (copyError) return { error: `Could not save the conditions: ${copyError.message}` };
      actualId = copy.id as string;
    }
  }

  // I changed something: each layer's pull-down says kept, swapped for a wax
  // from the box, or skipped. product_id follows the box row, as
  // save_wax_session() does, so History still names the wax later.
  if (rating.waxed === "changed") {
    for (const [key, raw] of formData.entries()) {
      if (!key.startsWith("layer_")) continue;
      const layerId = key.slice(6);
      const choice = String(raw);
      if (!/^[0-9a-f-]{36}$/i.test(layerId) || choice === "") continue;
      if (choice === "skip") {
        const { error: e } = await supabase.from("wax_session_layers").delete().eq("id", layerId).eq("session_id", id);
        if (e) return { error: `Could not change the waxes: ${e.message}` };
      } else if (/^[0-9a-f-]{36}$/i.test(choice)) {
        const { data: boxRow } = await supabase.from("user_products").select("product_id").eq("id", choice).maybeSingle();
        if (!boxRow) return { error: "That wax is no longer in your box." };
        const { error: e } = await supabase
          .from("wax_session_layers")
          .update({ user_product_id: choice, product_id: boxRow.product_id, custom_product: null })
          .eq("id", layerId)
          .eq("session_id", id);
        if (e) return { error: `Could not change the waxes: ${e.message}` };
      }
    }
  }

  const { error: saveError } = await supabase
    .from("wax_sessions")
    .update({
      glide_rating: rating.glide_rating,
      grip_rating: rating.grip_rating,
      durability_rating: rating.durability_rating,
      kick_feel: rating.kick_feel,
      glide_track: rating.glide_track,
      grip_track: rating.grip_track,
      notes: rating.notes,
      strava_url: strava.link,
      durability_km: km.value,
      durability_hours: hours.value,
      pace_s_per_km: pace.value,
      actual_conditions_id: actualId,
      status: "completed",
    })
    .eq("id", id);
  if (saveError) return { error: `Could not save the ratings: ${saveError.message}` };

  revalidatePath("/history");
  revalidatePath("/");
  redirect(afterRating(id));
}

/** Layers and photo records go with it (on delete cascade); the photo files are removed too. */
/**
 * Deletes a session; `back` is where to land (History by default, Today for
 * one deleted before it was rated, or the Session tab's list), or "stay" to keep the page it was deleted from
 * (Record a wax job's "Use an earlier session" list).
 */
export async function deleteSession(id: string, back: "/" | "/history" | "/plan" | "stay" = "/history") {
  const { supabase } = await signedIn();
  const { data: photos } = await supabase.from("wax_session_photos").select("storage_path").eq("session_id", id);
  const { data: session } = await supabase
    .from("wax_sessions")
    .select("actual_conditions_id")
    .eq("id", id)
    .maybeSingle();
  await supabase.from("wax_sessions").delete().eq("id", id);
  // Observed conditions belong to this session alone.
  if (session?.actual_conditions_id) await supabase.from("conditions").delete().eq("id", session.actual_conditions_id);
  if (photos?.length) await supabase.storage.from("session-photos").remove(photos.map((p) => p.storage_path));
  revalidatePath("/history");
  revalidatePath("/plan");
  if (back === "stay") {
    refresh();
    return;
  }
  revalidatePath("/");
  redirect(back === "/plan" ? "/plan" : back === "/" ? "/" : "/history");
}

export async function deletePhoto(sessionId: string, photoId: string) {
  const { supabase } = await signedIn();
  const { data } = await supabase
    .from("wax_session_photos")
    .delete()
    .eq("id", photoId)
    .select("storage_path")
    .maybeSingle();
  if (data?.storage_path) await supabase.storage.from("session-photos").remove([data.storage_path]);
  revalidatePath(`/history/${sessionId}`);
}

type Forecast = { window: ForecastWindow; error?: undefined; deviceUrl?: undefined } | { window?: undefined; error: string; deviceUrl?: string };

/**
 * "Skied on this wax again today": a new session for today on the same waxes
 * and skis, without re-waxing, linked to the original wax job (the owner's
 * idea). It needs Today's location and Skiing Conditions, like Record a wax
 * job, because the day's conditions are the point; without them Today says
 * what to set first. Today's forecast is saved with it, the session counts as
 * waxed, and it opens on its own page to be skied and rated.
 */
export async function carryOver(sourceId: string, from: "carry" | "session" = "session") {
  const { supabase } = await signedIn();
  const [{ source }, today, snowCheck] = await Promise.all([loadCopy(supabase, sourceId), loadTodayVenue(supabase), loadSnowCheck(supabase)]);
  if (!source) redirect("/history");
  if (recordBlocker(today.id, snowCheck, today.day)) redirect("/?carry=conditions");

  const src = source as typeof source & { carried_from: string | null };
  const root = rootOf(src);
  // The same rule as the button (a stale page, or the back button, can still post).
  const tz = await readerTimeZone();
  const refusal = await loadCarryRefusal(
    supabase,
    { id: sourceId, occurred_at: src.occurred_at as string, carried_from: src.carried_from, ski_id: src.ski_id as string | null, skier_id: src.skier_id as string | null },
    (iso) => dayIn(new Date(iso), tz) === today.day,
  );
  if (refusal?.reason === "today") redirect(`/session/${refusal.sessionId}`);
  if (refusal) redirect(`/session/${sourceId}`);
  const { data: days } = await supabase.from("wax_sessions").select("carry_day").eq("carried_from", root);
  const day = nextDay((days ?? []).map((d) => d.carry_day as number | null));

  const now = new Date();
  const p = carryPayload(src, today.id, now);
  const { window: w } = await forecastAt(supabase, today.id as string, now.toISOString());
  if (w) {
    const { data: auth } = await supabase.auth.getUser();
    const { data: row } = await supabase
      .from("conditions")
      .insert({ ...draftFromWindow(w, snowCheck), observed_at: now.toISOString(), user_id: auth.user?.id, source: "forecast" })
      .select("id")
      .single();
    if (row) p.session.forecast_conditions_id = row.id as string;
  }

  const { data: id, error } = await supabase.rpc("save_wax_session", { p_id: null, p_session: p.session, p_actual: null, p_layers: p.layers });
  redirectIfRefused(error);
  if (error || !id) redirect(`/session/${sourceId}?carry=failed`);
  // Already on the skis: waxed now. The skier is the original's (the pair's
  // owner fills it anyway when there are skis).
  await supabase
    .from("wax_sessions")
    .update({ waxed_at: now.toISOString(), carried_from: root, carry_day: day, ...(src.ski_id ? {} : { skier_id: src.skier_id }) })
    .eq("id", id as string);
  revalidatePath("/plan");
  revalidatePath("/history");
  // From the list of pairs: the page offers Undo, for a pair picked by mistake.
  redirect(`/session/${id as string}${from === "carry" ? "?saved=picked" : ""}`);
}

/** The two-hour forecast at a venue from an exact moment, or why there is none. */
async function forecastAt(supabase: Awaited<ReturnType<typeof createClient>>, venueId: string, at: string): Promise<Forecast> {
  const venue = (await loadVenues(supabase, { includeHidden: true })).filter(forecastable).find((v) => v.id === venueId);
  if (!venue) return { error: "That venue has no position, so there is no forecast for it." };
  const r = await forecastFor(venue, { at, hours: 2 });
  return r.window ? { window: r.window } : { error: r.error ?? "No forecast for that date.", deviceUrl: r.deviceUrl };
}

/**
 * Record a wax job's weather card, asked again each
 * time the date, time or venue changes. `at` is the moment, as ISO.
 */
export async function recordForecast(venueId: string, at: string): Promise<Forecast> {
  const { supabase } = await signedIn();
  if (!/^[0-9a-f-]{36}$/i.test(venueId) || Number.isNaN(Date.parse(at))) return { error: "Choose a venue and a time." };
  return forecastAt(supabase, venueId, at);
}

/**
 * "Skied today", on a wax job recorded as not skied yet: it takes
 * today's venue, now as its time and that venue's forecast, with Today's
 * Skiing Conditions, like Record a wax job; the waxing date (waxed_at) stays.
 * Then it carries on as any session at Ski: I'm Done Skiing, then the rating.
 */
export async function skiOnItToday(sessionId: string, from: "carry" | "session" = "session") {
  const { supabase, userId } = await signedIn();
  const { data: s } = await supabase.from("wax_sessions").select("id, awaiting_ski").eq("id", sessionId).maybeSingle();
  if (!s) redirect("/plan");
  if (!s.awaiting_ski) redirect(`/session/${sessionId}`);
  const [today, snowCheck] = await Promise.all([loadTodayVenue(supabase), loadSnowCheck(supabase)]);
  // The button waits for these on the page too; this covers a stale page.
  if (recordBlocker(today.id, snowCheck, today.day) || !today.id) redirect(`/session/${sessionId}`);
  const now = new Date().toISOString();
  const { window: w } = await forecastAt(supabase, today.id, now);
  let forecastId: string | null = null;
  if (w) {
    const { data: row } = await supabase
      .from("conditions")
      .insert({ ...draftFromWindow(w, snowCheck), observed_at: now, user_id: userId, source: "forecast" })
      .select("id")
      .single();
    forecastId = (row?.id as string | undefined) ?? null;
  }
  await supabase
    .from("wax_sessions")
    .update({ occurred_at: now, venue_id: today.id, forecast_conditions_id: forecastId, awaiting_ski: false })
    .eq("id", sessionId);
  revalidatePath("/plan");
  redirect(`/session/${sessionId}${from === "carry" ? "?saved=picked" : ""}`);
}

export type PastDayState = { error?: string };

/**
 * "Skied on another day" (the owner's request, 9 December 2026): a day
 * skied on waxed skis, recorded afterwards, up to PAST_DAYS back. The skier
 * picks the pair on Record a ski on previously waxed skis, then the day, morning or
 * afternoon, where, and that day's snow. The weather is Open-Meteo's own
 * record for that date, hour and venue, looked up now. Two kinds of pick:
 * a later day on a rated wax job (as carryOver), or the first day of a wax
 * job waxed for a future ski (`first`, as skiOnItToday). Skiing is over, so
 * the session is marked done and opens on How did it go?. Today's location
 * and Skiing Conditions are not needed: the conditions are that day's.
 */
export async function recordPastDay(_prev: PastDayState, form: FormData): Promise<PastDayState> {
  const { supabase, userId } = await signedIn();
  const [today, tz] = await Promise.all([loadTodayVenue(supabase), readerTimeZone()]);
  const day = readPastDay(form.get("day"), today.day);
  if (!day) return { error: `Pick a day in the last ${PAST_DAYS} days, before today.` };
  const time = PARTS[readPart(form.get("part"))];
  const venue = (await loadVenues(supabase, { includeHidden: true })).find((v) => v.id === String(form.get("venue_id") ?? ""));
  if (!venue) return { error: "Pick where you skied." };
  const read = readSnowForm(form, { day, venue_id: venue.id }, new Date());
  if ("error" in read) return { error: read.error };
  const pick = String(form.get("pick") ?? "");
  const first = form.get("first") === "1";
  const isOn = (iso: string) => dayIn(new Date(iso), tz) === day;
  const dayStart = localToIso(day, "00:00", tz);
  const busy = "That pair already has a session on that day. Find it on the Sessions tab, or in History once rated.";
  const rewaxed = "Those skis were waxed again before that day, so this wax was no longer on them.";

  // The pick, checked before anything is written.
  type Pair = { id: string; occurred_at: string; carried_from: string | null; ski_id: string | null; skier_id: string | null };
  let carrySource: Awaited<ReturnType<typeof loadCopy>>["source"] = null;
  if (first) {
    const { data: s } = await supabase.from("wax_sessions").select("id, awaiting_ski, waxed_at, ski_id, skier_id").eq("id", pick).maybeSingle();
    if (!s || !s.awaiting_ski || !s.waxed_at) return { error: "That wax job is no longer waiting to be skied." };
    if (dayIn(new Date(s.waxed_at as string), tz) > day) return { error: "Those skis were waxed after that day. Pick a later day." };
    const pair: Pair = { id: s.id as string, occurred_at: s.waxed_at as string, carried_from: null, ski_id: s.ski_id as string | null, skier_id: s.skier_id as string | null };
    const refusal = await loadCarryRefusal(supabase, pair, isOn, dayStart);
    if (refusal?.reason === "today" && refusal.sessionId !== s.id) return { error: busy };
    if (refusal?.reason === "rewaxed") return { error: rewaxed };
  } else {
    const { source } = await loadCopy(supabase, pick);
    if (!source || source.status !== "completed") return { error: "That wax job could not be found, or is not rated yet." };
    if (dayIn(new Date(source.occurred_at as string), tz) >= day) return { error: "That wax job is from that day or later. Pick a later day." };
    const pair: Pair = {
      id: pick,
      occurred_at: source.occurred_at as string,
      carried_from: source.carried_from,
      ski_id: source.ski_id,
      skier_id: source.skier_id,
    };
    const refusal = await loadCarryRefusal(supabase, pair, isOn, dayStart);
    if (refusal?.reason === "today") return { error: busy };
    if (refusal) return { error: rewaxed };
    carrySource = source;
  }

  // That day's weather, at the venue's own morning or afternoon hour.
  const r = forecastable(venue) ? await forecastFor(venue, { date: day, time, hours: 2 }) : null;
  const w = r?.window;
  // With no weather (no position, or the service down) the reader's clock stands in for the venue's.
  const occurred = w ? w.startIso : localToIso(day, time, tz);
  const c = read.check;
  const { data: row, error: condError } = await supabase
    .from("conditions")
    .insert(
      w
        ? { ...draftFromWindow(w, c), observed_at: occurred, user_id: userId, source: "forecast" }
        : {
            venue_id: venue.id,
            observed_at: occurred,
            user_id: userId,
            source: "observed",
            snow_temp_c: c.snow_temp_c,
            snow_temp_estimated: !c.measured,
            snow_humidity_band: c.snow_humidity_band,
            snow_type: c.snow_type,
            track: c.track,
          },
    )
    .select("id")
    .single();
  if (condError || !row) return { error: `Could not save that day's conditions: ${condError?.message ?? "no reply"}` };
  const now = new Date().toISOString();

  if (first) {
    const { error } = await supabase
      .from("wax_sessions")
      .update({ occurred_at: occurred, venue_id: venue.id, forecast_conditions_id: row.id as string, awaiting_ski: false, done_at: now })
      .eq("id", pick)
      .select("id")
      .single();
    if (error) return { error: `Could not save the day: ${error.message}` };
    revalidatePath("/plan");
    redirect(`/session/${pick}`);
  }

  const src = carrySource as NonNullable<typeof carrySource>;
  const root = rootOf(src);
  const { data: days } = await supabase.from("wax_sessions").select("occurred_at").eq("carried_from", root);
  const n = dayNumberOn(((days ?? []) as { occurred_at: string }[]).map((d) => dayIn(new Date(d.occurred_at), tz)), day);
  const p = carryPayload(src, venue.id, new Date(occurred));
  p.session.forecast_conditions_id = row.id as string;
  const { data: id, error } = await supabase.rpc("save_wax_session", { p_id: null, p_session: p.session, p_actual: null, p_layers: p.layers });
  if (error || !id) return { error: `Could not save the day: ${error?.message ?? "no reply"}` };
  // The wax was on the skis already; skiing is over, so it waits only for a rating.
  // The database numbers the days in date order (renumber_carry_days).
  await supabase
    .from("wax_sessions")
    .update({ waxed_at: occurred, done_at: now, carried_from: root, carry_day: n, ...(src.ski_id ? {} : { skier_id: src.skier_id }) })
    .eq("id", id as string);
  revalidatePath("/plan");
  revalidatePath("/history");
  redirect(`/session/${id as string}`);
}

/**
 * Undo a pair picked on Record a ski on previously waxed skis (the owner changed
 * their mind, went back and found the pair gone: it already had today's
 * session). Only while that session is untouched: not done, not rated, no
 * photos. A later day is deleted; a wax job waxed for a future ski goes back
 * to waiting (no venue or forecast, its waxing time as its time). Back to the list.
 */
export async function undoPick(sessionId: string) {
  const { supabase } = await signedIn();
  const { data: s } = await supabase
    .from("wax_sessions")
    .select("id, status, done_at, carry_day, awaiting_ski, waxed_at, occurred_at")
    .eq("id", sessionId)
    .maybeSingle();
  if (!s || !undoable(s)) redirect("/carry");
  const { count: photos } = await supabase.from("wax_session_photos").select("id", { count: "exact", head: true }).eq("session_id", sessionId);
  if (photos) redirect(`/session/${sessionId}`);
  if (s.carry_day !== null) {
    await supabase.from("wax_sessions").delete().eq("id", sessionId);
  } else {
    await supabase
      .from("wax_sessions")
      .update({ occurred_at: s.waxed_at, venue_id: null, forecast_conditions_id: null, awaiting_ski: true })
      .eq("id", sessionId);
  }
  revalidatePath("/plan");
  redirect("/carry");
}

