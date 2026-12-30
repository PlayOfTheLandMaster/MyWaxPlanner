import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { InsightSession } from "./insights";
import { withCustomerDay, type CustomerDay } from "./customer-weather";

// Insights' read: every finished session for one skier (or everyone), with the
// waxes used. Runs as the signed-in user, so Row Level Security keeps it to
// their own history.

const PAGE = 1000;
const MAX = 5000;
const CHUNK = 100;

export async function loadInsightSessions(supabase: SupabaseClient, skier: string | undefined): Promise<InsightSession[]> {
  const rows: Omit<InsightSession, "waxes">[] = [];
  for (let from = 0; from < MAX; from += PAGE) {
    let q = supabase
      .from("wax_session_list")
      .select(
        "id, technique, snow_temp_c, glide_rating, grip_rating, durability_rating, kick_feel, pace_s_per_km, carried_from, carry_day, occurred_at, venue_name, ski_name, air_temp_c",
      )
      .eq("status", "completed")
      .order("occurred_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE - 1);
    if (skier === "me") q = q.is("skier_id", null);
    else if (skier && skier !== "all") q = q.eq("skier_id", skier);
    const { data, error } = await q;
    if (error) throw new Error(`Could not read your history: ${error.message}`);
    rows.push(...((data ?? []) as Omit<InsightSession, "waxes">[]));
    if ((data ?? []).length < PAGE) break;
  }

  const waxes = new Map<string, InsightSession["waxes"]>();
  const customers = new Map<string, CustomerDay>();
  const extra = new Map<string, { forecast_air_c: number | null; ski_category: string | null }>();
  for (let i = 0; i < rows.length; i += CHUNK) {
    const ids = rows.slice(i, i + CHUNK).map((r) => r.id);
    const { data, error } = await supabase
      .from("wax_session_layers")
      .select(
        "session_id, zone, layer_role, custom_product, product:products (name, published_temp_min_c, published_temp_max_c, brand:brands (name, temperature_basis))",
      )
      .in("session_id", ids);
    if (error) throw new Error(`Could not read your waxes: ${error.message}`);
    for (const l of (data ?? []) as unknown as {
      session_id: string;
      zone: "glide" | "grip";
      layer_role: string | null;
      custom_product: string | null;
      product: {
        name: string;
        published_temp_min_c: number | null;
        published_temp_max_c: number | null;
        brand: { name: string; temperature_basis: "air" | "snow" } | null;
      } | null;
    }[]) {
      if (l.layer_role === "cleaning") continue;
      const name = l.product ? [l.product.brand?.name, l.product.name].filter(Boolean).join(" ") : l.custom_product?.trim();
      if (!name) continue;
      waxes.set(l.session_id, [...(waxes.get(l.session_id) ?? []), { zone: l.zone, name, range: printedAirRange(l.product) }]);
    }
    // The forecast's air (read by id: a session has two conditions rows, both on
    // composite keys) and whether a classic pair is waxable or skin.
    const { data: more, error: moreError } = await supabase.from("wax_sessions").select("id, forecast_conditions_id, ski:skis (category)").in("id", ids);
    if (moreError) throw new Error(`Could not read your forecasts: ${moreError.message}`);
    const links = (more ?? []) as unknown as { id: string; forecast_conditions_id: string | null; ski: { category: string | null } | null }[];
    const conditionIds = links.map((m) => m.forecast_conditions_id).filter((c): c is string => !!c);
    const air = new Map<string, number | null>();
    if (conditionIds.length) {
      const { data: cs, error: cError } = await supabase.from("conditions").select("id, air_temp_c").in("id", conditionIds);
      if (cError) throw new Error(`Could not read your forecasts: ${cError.message}`);
      for (const c of cs ?? []) air.set(c.id as string, num(c.air_temp_c));
    }
    // What a shop's customers said, with their day's weather; nobody else has any.
    const { data: said, error: saidError } = await supabase
      .from("label_ratings")
      .select("session_id, skied_on, place, air_temp_c, snow_temp_c")
      .in("session_id", ids);
    if (saidError) throw new Error(`Could not read your customers' ratings: ${saidError.message}`);
    for (const c of said ?? []) {
      customers.set(c.session_id as string, {
        skied_on: c.skied_on as string | null,
        place: c.place as string | null,
        air_temp_c: num(c.air_temp_c),
        snow_temp_c: num(c.snow_temp_c),
      });
    }
    for (const m of links) {
      extra.set(m.id, { forecast_air_c: m.forecast_conditions_id ? (air.get(m.forecast_conditions_id) ?? null) : null, ski_category: m.ski?.category ?? null });
    }
  }

  return rows.map((r) => withCustomerDay({
    ...r,
    snow_temp_c: r.snow_temp_c === null ? null : Number(r.snow_temp_c),
    // A numeric column can arrive as text.
    pace_s_per_km: r.pace_s_per_km == null ? null : Number(r.pace_s_per_km),
    air_temp_c: num(r.air_temp_c),
    forecast_air_c: extra.get(r.id)?.forecast_air_c ?? null,
    ski_category: extra.get(r.id)?.ski_category ?? null,
    waxes: waxes.get(r.id) ?? [],
  }, customers.get(r.id)));
}

// A numeric column can arrive as text.
function num(v: unknown): number | null {
  return v == null || v === "" ? null : Number(v);
}

/** The air range printed on the tin, colder end first; none for a brand that prints snow, or a wax typed in. */
function printedAirRange(p: { published_temp_min_c: number | null; published_temp_max_c: number | null; brand: { temperature_basis: string } | null } | null) {
  if (!p || p.brand?.temperature_basis !== "air" || p.published_temp_min_c == null || p.published_temp_max_c == null) return null;
  const a = Number(p.published_temp_min_c);
  const b = Number(p.published_temp_max_c);
  return [Math.min(a, b), Math.max(a, b)] as [number, number];
}
