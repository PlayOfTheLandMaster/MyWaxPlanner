import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { chartRow, type ChartInput, type ChartLayer, type ChartRow } from "./chart";

type Ski = { id: string; code: string; skier_id: string | null; name: string; technique: string; gripType: string | null; maker: string | null; grind: string | null; length: number | null; skin: boolean };

type JobRow = {
  id: string;
  ski_id: string;
  occurred_at: string;
  waxed_at: string | null;
  status: "planned" | "completed";
  venue_label: string | null;
  glide_rating: number | null;
  grip_rating: number | null;
  pace_s_per_km: number | string | null;
  actual_conditions_id: string | null;
  forecast_conditions_id: string | null;
  venue: { name: string } | null;
  layers: { zone: "glide" | "grip"; position: number; custom_product: string | null; product: { name: string; brand: { name: string } | null } | null }[];
};

/**
 * The chart's rows for these skis: each pair's last wax job (a fresh one, not
 * a later day on the same wax, and only once waxed: Done Waxing pressed, or
 * rated), its layers, and from its later days how many days it has been skied
 * and the last ratings. The snow is the day's own reading, else the forecast.
 */
export async function loadChartRows(supabase: SupabaseClient, skis: Ski[], skierName: (id: string | null) => string): Promise<ChartRow[]> {
  const ids = skis.map((k) => k.id);
  const jobs = new Map<string, JobRow>();
  if (ids.length) {
    const { data } = await supabase
      .from("wax_sessions")
      .select(
        `id, ski_id, occurred_at, waxed_at, status, venue_label, glide_rating, grip_rating, pace_s_per_km, actual_conditions_id, forecast_conditions_id,
         venue:venues (name),
         layers:wax_session_layers (zone, position, custom_product, product:products (name, brand:brands (name)))`,
      )
      .in("ski_id", ids)
      .is("carried_from", null)
      .or("waxed_at.not.is.null,status.eq.completed")
      .order("occurred_at", { ascending: false })
      .limit(1000);
    for (const j of (data ?? []) as unknown as JobRow[]) if (!jobs.has(j.ski_id)) jobs.set(j.ski_id, j);
  }

  const roots = [...jobs.values()];
  const later = new Map<string, { occurred_at: string; glide_rating: number | null; grip_rating: number | null; pace_s_per_km: number | string | null }[]>();
  const snow = new Map<string, number | null>();
  if (roots.length) {
    const condIds = roots.flatMap((j) => [j.actual_conditions_id, j.forecast_conditions_id]).filter((x): x is string => !!x);
    const [days, conds] = await Promise.all([
      supabase.from("wax_sessions").select("carried_from, occurred_at, glide_rating, grip_rating, pace_s_per_km").in("carried_from", roots.map((j) => j.id)),
      condIds.length ? supabase.from("conditions").select("id, snow_temp_c").in("id", condIds) : Promise.resolve({ data: [] }),
    ]);
    for (const d of (days.data ?? []) as { carried_from: string; occurred_at: string; glide_rating: number | null; grip_rating: number | null; pace_s_per_km: number | string | null }[]) {
      later.set(d.carried_from, [...(later.get(d.carried_from) ?? []), d]);
    }
    for (const c of (conds.data ?? []) as { id: string; snow_temp_c: number | null }[]) snow.set(c.id, c.snow_temp_c === null ? null : Number(c.snow_temp_c));
  }

  return skis.map((ski) => {
    const j = jobs.get(ski.id);
    let job: ChartInput["job"] = null;
    if (j) {
      const days = [j, ...(later.get(j.id) ?? [])].sort((a, b) => b.occurred_at.localeCompare(a.occurred_at));
      const lastGlide = days.find((d) => d.glide_rating !== null)?.glide_rating ?? null;
      const lastGrip = days.find((d) => d.grip_rating !== null)?.grip_rating ?? null;
      // A numeric column can arrive as text.
      const lastPace = days.find((d) => d.pace_s_per_km !== null)?.pace_s_per_km ?? null;
      const layers: ChartLayer[] = (j.layers ?? []).map((l) => ({
        zone: l.zone,
        position: l.position,
        wax: l.product ? [l.product.brand?.name, l.product.name].filter(Boolean).join(" ") : l.custom_product,
      }));
      const actual = j.actual_conditions_id ? snow.get(j.actual_conditions_id) : null;
      const forecast = j.forecast_conditions_id ? snow.get(j.forecast_conditions_id) : null;
      job = {
        waxedAt: j.waxed_at ?? j.occurred_at,
        venue: j.venue?.name ?? j.venue_label,
        layers,
        days: days.length,
        glideRating: lastGlide,
        gripRating: lastGrip,
        pace: lastPace === null ? null : Number(lastPace),
        snowTempC: actual ?? forecast ?? null,
      };
    }
    return chartRow({ ski, skier: skierName(ski.skier_id), job });
  });
}
