"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { loadFormOptions } from "@/lib/history/load";
import { draftFromWindow } from "@/lib/history/record";
import { PARTS, localToIso, type Part } from "@/lib/history/past-day";
import { forecastable, loadVenues } from "@/lib/venues/load";
import { forecastFor } from "@/lib/weather/window";
import { readerTimeZone } from "@/lib/reader-zone";
import { dayIn } from "@/lib/venues/today";
import {
  WAX_FIELDS,
  isEmptyJob,
  layersOf,
  techniqueOf,
  tripDays,
  waxRowProblems,
  type Pair,
  type Suggestion,
  type WaxRow,
} from "@/lib/trips/wax-rows";
import { buildRecommendation, draftConditions } from "@/lib/recommend/load";
import { headlines } from "@/lib/recommend/headline";
import { loadWaxBoxes } from "@/lib/wax-box/boxes";
import { SKI_CATEGORIES, type SkiCategory } from "@/lib/skis/input";

export type WaxRowResult = { key: string; ok: boolean; message?: string };
export type WaxGridResult = { saved: number; results: WaxRowResult[]; error?: string; weather?: string };

const MAX_ROWS = 200;

/**
 * Saves the grid's rows as wax jobs on the trip, one per row, for one day,
 * morning or afternoon, at one venue (the owner's answers 1 and 2): that
 * day's weather is looked up once and shared, and Today's conditions are not
 * needed. A wax typed that is not in the box is kept by name for that job
 * only (answer 3). Never all-or-nothing: each row that can be saved is.
 * Each job is waxed, so it waits on the Sessions tab to be rated; a day
 * already past also counts as skied, and opens on How did it go?.
 */
export async function saveWaxRows(
  tripId: string,
  at: { day: string; part: Part; venueId: string },
  rows: WaxRow[],
): Promise<WaxGridResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { saved: 0, results: [], error: "You are signed out. Sign in again; the rows stay on this device." };
  const userId = auth.user.id;
  if (!Array.isArray(rows) || rows.length > MAX_ROWS) return { saved: 0, results: [], error: `Save at most ${MAX_ROWS} rows at a time.` };

  const { data: trip } = await supabase.from("trips").select("id, kind, starts_on, ends_on").eq("id", tripId).maybeSingle();
  if (!trip) return { saved: 0, results: [], error: "That trip is no longer on your account." };
  const day = String(at?.day ?? "");
  if (!tripDays(trip.starts_on as string, trip.ends_on as string | null).includes(day))
    return { saved: 0, results: [], error: "Pick one of the trip's days." };
  const venue = (await loadVenues(supabase, { includeHidden: true })).find((v) => v.id === String(at?.venueId ?? ""));
  if (!venue) return { saved: 0, results: [], error: "Pick where the skiing is." };
  const time = PARTS[at?.part === "pm" ? "pm" : "am"];

  const [options, onTrip, tz] = await Promise.all([
    loadFormOptions(supabase),
    supabase.from("trip_skiers").select("skier_id").eq("trip_id", tripId),
    readerTimeZone(),
  ]);
  const pairs = pairsOf(options.skis);
  const onTripIds = new Set((onTrip.data ?? []).map((r) => r.skier_id as string));
  const box = options.waxes;

  // Only the known cells, each a short string: what the browser sends is not trusted.
  const clean = rows
    .map((raw) => {
      const r = {
        key: String(raw?.key ?? ""),
        skierId: String(raw?.skierId ?? ""),
        ski: String(raw?.ski ?? ""),
        skip: raw?.skip === true,
      } as WaxRow;
      for (const f of WAX_FIELDS) r[f] = String(raw?.[f] ?? "").slice(0, 600);
      return r;
    })
    .filter((r) => !r.skip && !isEmptyJob(r));
  if (clean.length === 0) return { saved: 0, results: [] };

  // That day's weather at the venue, once for every row.
  const r = forecastable(venue) ? await forecastFor(venue, { date: day, time, hours: 2 }) : null;
  const w = r?.window;
  const occurred = w ? w.startIso : localToIso(day, time, tz);
  let conditionsId: string | null = null;
  if (w) {
    const { data: row } = await supabase
      .from("conditions")
      .insert({ ...draftFromWindow(w), observed_at: occurred, user_id: userId, source: "forecast" })
      .select("id")
      .single();
    conditionsId = (row?.id as string | undefined) ?? null;
  }
  const weather = w ? undefined : `No weather was found for ${venue.name} that day, so these jobs have none.`;

  // A pair already waxed for that day is left alone: a second Save after a dropped connection must not make two.
  const dayStart = localToIso(day, "00:00", tz);
  const dayEnd = new Date(Date.parse(dayStart) + 86_400_000).toISOString();
  const { data: sameDay } = await supabase
    .from("wax_sessions")
    .select("ski_id")
    .gte("occurred_at", dayStart)
    .lt("occurred_at", dayEnd)
    .not("ski_id", "is", null);
  const busy = new Set((sameDay ?? []).map((s) => s.ski_id as string));

  const today = dayIn(new Date(), tz);
  const past = day < today;
  const now = new Date().toISOString();
  const results: WaxRowResult[] = [];
  let saved = 0;
  for (const row of clean) {
    if (!onTripIds.has(row.skierId)) {
      results.push({ key: row.key, ok: false, message: "That skier is not on this trip." });
      continue;
    }
    const problems = Object.values(waxRowProblems(row, pairs));
    if (problems.length) {
      results.push({ key: row.key, ok: false, message: [...new Set(problems)].join(" ") });
      continue;
    }
    const pair = pairs.find((p) => p.id === row.ski);
    if (pair && busy.has(pair.id)) {
      results.push({ key: row.key, ok: false, message: `${pair.name} already has a wax job that day. Find it on the trip's page.` });
      continue;
    }
    const technique = techniqueOf(row.ski, pairs)!;
    const { data: id, error } = await supabase.rpc("save_wax_session", {
      p_id: null,
      p_session: {
        occurred_at: occurred,
        status: "planned",
        technique,
        ski_id: pair?.id ?? null,
        mode: trip.kind === "race" ? "race" : "recreational",
        venue_id: venue.id,
        forecast_conditions_id: conditionsId,
        notes: row.notes.trim() || null,
      },
      p_actual: null,
      p_layers: layersOf(row, box),
    });
    if (error || !id) {
      results.push({ key: row.key, ok: false, message: `Not saved: ${error?.message ?? "no reply"}` });
      continue;
    }
    // Columns save_wax_session does not know. The skier is set by the pair; with no pair, from the row.
    const { data: done } = await supabase
      .from("wax_sessions")
      .update({
        trip_id: tripId,
        waxed_by: row.waxedBy.trim().replace(/\s+/g, " ") || null,
        waxed_at: past ? occurred : now,
        ...(past ? { done_at: now } : {}),
        ...(pair ? {} : { skier_id: row.skierId }),
      })
      .eq("id", id as string)
      .select("id");
    if (!done?.length) {
      results.push({ key: row.key, ok: false, message: "Saved, but not linked to the trip. Open it from the Sessions tab." });
      continue;
    }
    if (pair) busy.add(pair.id);
    results.push({ key: row.key, ok: true });
    saved++;
  }
  revalidatePath(`/trips/${tripId}`);
  revalidatePath("/plan");
  return { saved, results, weather };
}

const pairsOf = (skis: Awaited<ReturnType<typeof loadFormOptions>>["skis"]): Pair[] =>
  skis.map((k) => ({ id: k.id, name: k.name, technique: k.technique as "classic" | "skate", skier_id: k.skier_id, category: k.category }));

export type SuggestResult = { byKind: Record<string, Suggestion>; error?: string };

/**
 * Suggest for everyone (the UX plan's layout 3): the app's glide wax and, on
 * waxable classic skis, grip wax, for the grid's day, time and venue, from the
 * picked wax box (null: all the waxes). The engine is asked once per kind of
 * ski in `kinds` (suggestionKind), with the trip's race or recreational mode.
 * Only waxes from the box are named, so each matches a box row on Save; a kind
 * the box has nothing for gets no suggestion. Nothing is saved here.
 */
export async function suggestWaxRows(
  tripId: string,
  at: { day: string; part: Part; venueId: string; boxId: string | null },
  kinds: string[],
): Promise<SuggestResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { byKind: {}, error: "You are signed out. Sign in again; the rows stay on this device." };
  const { data: trip } = await supabase.from("trips").select("id, kind, starts_on, ends_on").eq("id", tripId).maybeSingle();
  if (!trip) return { byKind: {}, error: "That trip is no longer on your account." };
  const day = String(at?.day ?? "");
  if (!tripDays(trip.starts_on as string, trip.ends_on as string | null).includes(day)) return { byKind: {}, error: "Pick one of the trip's days." };
  const venue = (await loadVenues(supabase, { includeHidden: true })).find((v) => v.id === String(at?.venueId ?? ""));
  if (!venue) return { byKind: {}, error: "Pick a venue first: the suggestion follows its weather." };
  const r = forecastable(venue) ? await forecastFor(venue, { date: day, time: PARTS[at?.part === "pm" ? "pm" : "am"], hours: 2 }) : null;
  if (!r?.window) return { byKind: {}, error: `No weather was found for ${venue.name} that day, so there is nothing to suggest from.` };
  const conditions = await draftConditions(supabase, draftFromWindow(r.window));
  if (!conditions) return { byKind: {}, error: "Pick a venue first: the suggestion follows its weather." };
  const box = (await loadWaxBoxes(supabase)).find((b) => b.id === at?.boxId) ?? null;
  const mode = trip.kind === "race" ? "race" : "recreational";

  const wanted = [...new Set((Array.isArray(kinds) ? kinds : []).map(String))].slice(0, 6);
  const byKind: Record<string, Suggestion> = {};
  for (const kind of wanted) {
    const [technique, grip] = kind.split(":");
    if (technique !== "skate" && technique !== "classic") continue;
    const gripType: SkiCategory = (SKI_CATEGORIES as readonly string[]).includes(grip) ? (grip as SkiCategory) : "waxable";
    const { result } = await buildRecommendation(supabase, conditions, {
      technique,
      gripType: technique === "classic" ? gripType : null,
      mode,
      family: "any",
      ski: null,
      box,
    });
    // The lead pick of each zone, and only from the box: a wax to buy cannot go on the skis today.
    const name = (zone: "glide" | "grip") => {
      const h = headlines(result.layers).find((x) => x.zone === zone);
      if (!h?.pick.product.user_product_id) return "";
      if (zone === "grip" && !["kick", "cover"].includes(h.layer.role)) return "";
      return `${h.pick.product.brand.name} ${h.pick.product.name}`;
    };
    byKind[kind] = { glide: name("glide"), grip: technique === "classic" ? name("grip") : "" };
  }
  return { byKind };
}
