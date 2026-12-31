import type { createClient } from "@/lib/supabase/server";
import { periodRange, type Filters } from "./filters";

type Client = Awaited<ReturnType<typeof createClient>>;

/** An id no row has: the filter's way of saying "none match". */
const NOBODY = "00000000-0000-0000-0000-000000000000";

/**
 * The History list's question, filters and sort included, so the list and the
 * spreadsheet download can never disagree about which sessions match.
 * `skier` is the resolved skier: the one in the address, or else
 * Everyone ("me", "all" or a skier id).
 */
export function historyQuery(
  supabase: Client,
  select: string,
  f: Filters,
  skier: string | undefined,
  now: Date,
  /** The account's season start month (1–12), for "this season" and named seasons. */
  startMonth?: number,
  /** With organizations ticked: the skiers in them (skiersInOrganizations), read first by the caller. */
  orgSkiers: string[] = [],
  /** With Waxed by ticked: the sessions waxed by those names (sessionsWaxedBy), read first by the caller. */
  waxedSessions: string[] = [],
  /** A shop's: Snow temperature is left out here, as the caller filters it on what the chart shows (byShown). */
  shop = false,
) {
  // Only rated sessions (the owner's call): one under way, or skied and not
  // rated yet, is on the Sessions tab until its rating lands it here.
  let query = supabase.from("wax_session_list").select(select).eq("status", "completed");
  const range = periodRange(f.period, now, startMonth);
  if (range?.from) query = query.gte("occurred_at", range.from);
  if (range?.to) query = query.lt("occurred_at", range.to);
  // Ticks within a group are any of them; the groups all apply.
  if (f.technique.length) query = query.in("technique", f.technique);
  if (skier === "me") query = query.is("skier_id", null);
  else if (skier && skier !== "all") query = query.eq("skier_id", skier);
  if (f.ski.length) query = query.in("ski_id", f.ski);
  // Ticked organizations with nobody in them match nothing, never everything.
  if (f.org.length) query = orgSkiers.length ? query.in("skier_id", orgSkiers) : query.eq("id", NOBODY);
  // wax_session_list has no waxed_by, so the sessions are found first; none matches nothing.
  if (f.waxer.length) query = waxedSessions.length ? query.in("id", waxedSessions) : query.eq("id", NOBODY);
  if (f.venue.length) query = query.in("venue_id", f.venue);
  if (f.mode.length) query = query.in("mode", f.mode);
  if (f.snow.length) query = query.in("snow_type", f.snow);
  if (f.snowhum.length) query = query.in("snow_humidity_band", f.snowhum);
  if (f.airhum.length) query = query.in("air_humidity_band", f.airhum);
  if (f.brand.length) query = query.overlaps("brand_names", f.brand);
  if (f.product) query = query.contains("product_ids", [f.product]);
  if (f.glide.length) query = query.in("glide_rating", f.glide);
  if (f.grip.length) query = query.in("grip_rating", f.grip);
  if (f.kick.length) query = query.in("kick_feel", f.kick);
  if (!shop && f.tmin !== undefined) query = query.gte("snow_temp_c", f.tmin);
  if (!shop && f.tmax !== undefined) query = query.lte("snow_temp_c", f.tmax);
  if (f.q) query = query.ilike("search_text", `%${f.q.toLowerCase().replace(/[%_\\]/g, (c) => `\\${c}`)}%`);
  if (f.sort === "glide") query = query.order("glide_rating", { ascending: false, nullsFirst: false });
  if (f.sort === "grip") query = query.order("grip_rating", { ascending: false, nullsFirst: false });
  if (f.sort === "snow_temp") query = query.order("snow_temp_c", { ascending: true, nullsFirst: false });
  // id last, so paging through a long export never skips or repeats a row.
  return query.order("occurred_at", { ascending: false }).order("id");
}
