import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { SkiCategory, Technique } from "@/lib/skis/input";
import type { PlannedLayer } from "./plan-compare";
import { loadShop } from "@/lib/shop/load";
import { fullName } from "@/lib/labels/shop-jobs";
import { loadHiddenVenueIds } from "@/lib/venues/load";
import { rangeBeside } from "@/lib/catalogue/labels";
import { tinForRange, type WaxTin } from "@/lib/weather/tin";

// The history's reads. All run as the signed-in user, so Row Level Security
// limits them to that skier's own sessions, skis, venues and wax box.

export type SkiOption = { id: string; name: string; technique: Technique; category: SkiCategory | null; skier_id: string | null; /** Its Ski ID; missing on a pair added a moment ago. */ code?: string | null };
/** `hidden`: a shared venue this account hid; still listed on a session that already names it. */
export type VenueOption = { id: string; name: string; hidden?: boolean };
export type WaxOption = {
  id: string; // user_products.id
  label: string; // "Swix Blue Extra"
  group: string; // glide | grip | solvent | consumable
  layer_roles: string[];
  iron_temp_c: number | null;
  /** What it is and how it goes on, for the layer's Method (methodForWax). */
  category: string;
  form: string | null;
  roto_wool: boolean;
  /** The wax-tin colour of its range, for the stripe beside a layer (tinForRange); null with no range. */
  tin: WaxTin | null;
  /** "−2 to −8 °C", shown beside the name (the owner's request); null when none is printed. */
  range: string | null;
};

export type FormOptions = { skis: SkiOption[]; venues: VenueOption[]; waxes: WaxOption[] };

export async function loadFormOptions(supabase: SupabaseClient): Promise<FormOptions> {
  const [shop, skis, venues, box, hidden, ownIron] = await Promise.all([
    loadShop(),
    supabase.from("skis").select("id, name, technique, category, skier_id, code, skier:skiers (name, first_name, last_name)").order("name"),
    supabase.from("venues").select("id, name").order("name"),
    supabase
      .from("user_products")
      .select("id, product_id, product:products!inner (name, category, form, roto_wool, category_group, layer_roles, iron_temp_c, published_temp_min_c, published_temp_max_c, temp_min_c, temp_max_c, brand:brands!inner (name))"),
    loadHiddenVenueIds(supabase),
    // The skier's own iron temperatures (Your iron temperature), for waxes the maker gives none for.
    supabase.from("user_snow_ranges").select("product_id, iron_temp_c").not("iron_temp_c", "is", null),
  ]);
  const failed = skis.error ?? venues.error ?? box.error;
  const yourIron = new Map((ownIron.data ?? []).map((r) => [r.product_id as string, Number(r.iron_temp_c)]));
  if (failed) throw new Error(`Could not read your skis, venues and waxes: ${failed.message}`);

  type BoxRow = {
    id: string;
    product_id: string;
    product: {
      name: string;
      category: string;
      form: string | null;
      roto_wool: boolean | null;
      category_group: string;
      layer_roles: string[];
      iron_temp_c: number | null;
      published_temp_min_c: number | null;
      published_temp_max_c: number | null;
      temp_min_c: number | null;
      temp_max_c: number | null;
      brand: { name: string };
    };
  };
  const waxes = ((box.data ?? []) as unknown as BoxRow[])
    .map((r) => ({
      id: r.id,
      label: `${r.product.brand.name} ${r.product.name}`,
      group: r.product.category_group,
      layer_roles: r.product.layer_roles,
      // The maker's figure first; the skier's own fills a gap (as applySnowRanges does).
      iron_temp_c: r.product.iron_temp_c ?? yourIron.get(r.product_id) ?? null,
      category: r.product.category,
      form: r.product.form,
      roto_wool: r.product.roto_wool === true,
      tin: tinForRange(r.product),
      range: rangeBeside(r.product),
    }))
    .sort((a, b) => a.label.localeCompare(b.label));

  // A pair that belongs to one of the account's skiers is labelled with their name.
  const skiOptions = (skis.data ?? []).map((k) => {
    // As every screen names them: a shop's customer by whole name, since the form takes the owner off by that name.
    const by = k.skier as unknown as Parameters<typeof fullName>[0];
    const owner = by && (shop ? fullName(by, by.name) : by.name);
    return { id: k.id, technique: k.technique, category: k.category, code: k.code, skier_id: (k.skier_id as string | null) ?? null, name: owner ? `${owner}: ${k.name}` : k.name } as SkiOption;
  });
  return { skis: skiOptions, venues: ((venues.data ?? []) as VenueOption[]).map((v) => ({ ...v, hidden: hidden.has(v.id) })), waxes };
}

export type SessionLayer = {
  id: string;
  zone: "glide" | "grip";
  position: number;
  layer_role: string | null;
  product_id: string | null;
  user_product_id: string | null;
  custom_product: string | null;
  method: string | null;
  iron_temp_c: number | null;
  passes: number | null;
  scrape_brush_steps: string | null;
  notes: string | null;
  product: {
    name: string;
    fluoro_status: string;
    /** The printed (air) range and the snow range, for the tin colour beside the layer. */
    published_temp_min_c: number | null;
    published_temp_max_c: number | null;
    temp_min_c: number | null;
    temp_max_c: number | null;
    /** The maker's own steps, shown under the layer while waxing. */
    maker_steps?: string | null;
    brand: { name: string };
  } | null;
};

export type Conditions = {
  air_temp_c: number | null;
  snow_temp_c: number | null;
  snow_temp_estimated: boolean;
  air_rh_pct: number | null;
  air_humidity_band: string | null;
  snow_humidity_band: string | null;
  snow_type: string | null;
  new_snow_cm: number | null;
  sky: string | null;
  wind_kmh: number | null;
  debris: string | null;
  track: string | null;
};

export type Session = {
  id: string;
  occurred_at: string;
  status: "planned" | "completed";
  technique: Technique;
  mode: "recreational" | "race";
  ski_id: string | null;
  venue_id: string | null;
  event_name: string | null;
  event_distance_km: number | null;
  event_result: string | null;
  finish_notes: string | null;
  finish_tags: string[];
  glide_rating: number | null;
  grip_rating: number | null;
  durability_rating: number | null;
  durability_km: number | null;
  durability_hours: number | null;
  kick_feel: "slipping" | "good" | "icing" | null;
  glide_track: "in_track" | "out_of_track" | null;
  grip_track: "in_track" | "out_of_track" | null;
  notes: string | null;
  /** The Strava activity, a checked https link to Strava, or null. */
  strava_url: string | null;
  /** Pace as Strava showed it, seconds per km, or null. */
  pace_s_per_km: number | null;
  ski: { name: string; category: string | null } | null;
  skier: { name: string } | null;
  /** The skier the session is for; null is the account holder. */
  skier_id: string | null;
  venue: { name: string } | null;
  actual: Conditions | null;
  forecast: Conditions | null;
  layers: SessionLayer[];
  photos: { id: string; storage_path: string; caption: string | null }[];
  /** What the app recommended, when the session came from a plan. */
  plan: SessionPlan | null;
  /** Procedure steps ticked (0-based positions in plan.steps). */
  wax_steps_done: number[];
  /** When the skier finished waxing, if they have. */
  waxed_at: string | null;
  /** When the skier marked the session Done (skied, not rated yet). */
  done_at: string | null;
  /** A later day skied on an earlier wax job without re-waxing: that job's id, and this day's number (2, 3, …). */
  carried_from: string | null;
  carry_day: number | null;
  /** Waxed, not skied on yet: no venue or forecast until Skied today. */
  awaiting_ski: boolean;
  /** Who waxed, as typed in Quick entry's grid; null otherwise. */
  waxed_by: string | null;
  /** A shop's own: its number for the job, the air temperature it is for, and whether the skis were in the hot box. */
  transaction_no: string | null;
  expected_temp_c: number | null;
  hot_box: boolean;
};

export type SessionPlan = {
  /** The wax the plan picked for each layer (by zone and role), for comparing with what was used. */
  picks: PlannedLayer[];
  /** The procedure, in order, grouped by section ("Glide", "Grip", "Finish"…). */
  steps: { section: string; text: string }[];
  /** Why each layer was picked, by zone and role. */
  reasons: { zone: string; layer_role: string; reason: string | null; fit: string | null }[];
};

const CONDITION_COLUMNS = `air_temp_c, snow_temp_c, snow_temp_estimated, air_rh_pct, air_humidity_band,
  snow_humidity_band, snow_type, new_snow_cm, sky, wind_kmh, debris, track`;

export async function loadSession(supabase: SupabaseClient, id: string): Promise<Session | null> {
  const { data, error } = await supabase
    .from("wax_sessions")
    .select(
      `id, occurred_at, status, technique, mode, ski_id, venue_id, event_name, event_distance_km,
       event_result, finish_notes, finish_tags, glide_rating, grip_rating, durability_rating,
       durability_km, durability_hours, kick_feel, glide_track, grip_track, notes, strava_url, pace_s_per_km, actual_conditions_id, forecast_conditions_id,
       recommendation_id, wax_steps_done, waxed_at, done_at, skier_id, venue_label, carried_from, carry_day, awaiting_ski, waxed_by, transaction_no, expected_temp_c, hot_box,
       ski:skis (name, category), skier:skiers (name), venue:venues (name),
       layers:wax_session_layers (id, zone, position, layer_role, product_id, user_product_id, custom_product,
         method, iron_temp_c, passes, scrape_brush_steps, notes,
         product:products (name, fluoro_status, published_temp_min_c, published_temp_max_c, temp_min_c, temp_max_c, maker_steps, brand:brands (name))),
       photos:wax_session_photos (id, storage_path, caption)`,
    )
    .eq("id", id)
    .maybeSingle();
  if (error) {
    if (error.code === "22P02") return null; // not a uuid: simply not found
    throw new Error(`Could not read the session: ${error.message}`);
  }
  if (!data) return null;

  // Two foreign keys point at conditions, so they are read by id rather than
  // embedded, which would need the constraint names spelled out.
  const ids = [data.actual_conditions_id, data.forecast_conditions_id].filter(Boolean) as string[];
  const conds = new Map<string, Conditions>();
  if (ids.length) {
    const { data: rows } = await supabase.from("conditions").select(`id, ${CONDITION_COLUMNS}`).in("id", ids);
    for (const r of rows ?? []) conds.set(r.id as string, r as unknown as Conditions);
  }

  let plan: SessionPlan | null = null;
  if (data.recommendation_id) {
    const { data: rec } = await supabase
      .from("recommendations")
      .select("procedure_steps, layers")
      .eq("id", data.recommendation_id)
      .maybeSingle();
    if (rec) {
      const steps = Array.isArray(rec.procedure_steps) ? rec.procedure_steps : [];
      const layers = Array.isArray(rec.layers) ? rec.layers : [];
      // Names of the waxes the plan picked; one read for all of them.
      const pickIds = [...new Set(layers.map((l: Record<string, unknown>) => l.product_id).filter((x: unknown): x is string => typeof x === "string"))];
      const names = new Map<string, string>();
      if (pickIds.length) {
        const { data: prods } = await supabase.from("products").select("id, name, brand:brands (name)").in("id", pickIds);
        for (const p of prods ?? []) {
          const brand = (p.brand as unknown as { name: string } | null)?.name;
          names.set(p.id as string, brand ? `${brand} ${p.name}` : (p.name as string));
        }
      }
      plan = {
        picks: layers.map((l: Record<string, unknown>) => ({
          zone: String(l.zone ?? ""),
          layer_role: String(l.layer_role ?? ""),
          product_id: typeof l.product_id === "string" ? l.product_id : null,
          name: typeof l.product_id === "string" ? (names.get(l.product_id) ?? null) : null,
        })),
        steps: steps
          .filter((x: { text?: unknown }) => typeof x?.text === "string")
          .map((x: { section?: unknown; text: string }) => ({ section: typeof x.section === "string" ? x.section : "", text: x.text })),
        reasons: layers.map((l: Record<string, unknown>) => ({
          zone: String(l.zone ?? ""),
          layer_role: String(l.layer_role ?? ""),
          reason: typeof l.reason === "string" ? l.reason : null,
          fit: typeof l.fit === "string" ? l.fit : null,
        })),
      };
    }
  }

  const session = data as unknown as Session & {
    actual_conditions_id: string | null;
    forecast_conditions_id: string | null;
    recommendation_id: string | null;
    venue_label: string | null;
  };
  // A deleted venue's name, kept on the session ("Keep the name only").
  if (!session.venue && session.venue_label) session.venue = { name: session.venue_label };
  session.layers.sort((a, b) => (a.zone === b.zone ? a.position - b.position : a.zone === "glide" ? -1 : 1));
  return {
    ...session,
    actual: session.actual_conditions_id ? (conds.get(session.actual_conditions_id) ?? null) : null,
    forecast: session.forecast_conditions_id ? (conds.get(session.forecast_conditions_id) ?? null) : null,
    plan,
    wax_steps_done: (session.wax_steps_done ?? []).map(Number),
  };
}
