// The recommendation engine. Pure functions, no database: the Plan page loads
// the data, this decides. Brand-neutral by construction: a wax is scored only
// on what it says about itself (category, ranges, snow types, humidity,
// fluoro status) and on how it went for this skier before. Brand never counts.
//
// 1. Rules (the `rules` table) decide which layers the plan has and which
//    wax categories suit each layer under today's conditions.
// 2. Every wax of a suitable category is scored on temperature, snow type,
//    humidity, category weight and the skier's own history. Temperature is
//    air by default (the printed range against the forecast's air), and snow
//    only when the skier measured it and the wax has a snow range
//    (temperatureBasis).
// 3. The best wax in the box is the pick; better ones from the catalogue are
//    offered to buy. Race plans only use fluoro-free waxes.
// 4. The procedure is built from the layers, using only tools the skier owns.

import type { Product } from "@/lib/wax-box/load";
import type { HumidityBand, SnowType } from "@/lib/catalogue/vocab";
import { rangeFor } from "@/lib/wax-box/old-snow";
import { narrows } from "@/lib/catalogue/all-snow";
import { HUMIDITY_BANDS, SNOW_TYPES } from "@/lib/catalogue/vocab";

export type Mode = "recreational" | "race";
export type GripType = "waxable" | "skin" | "zero" | "hairies" | null;

export type Conditions = {
  snow_temp_c: number | null;
  /**
   * False only when the skier typed the snow temperature in (measured it);
   * true or absent means it is the forecast's estimate. See temperatureBasis.
   */
  snow_temp_estimated?: boolean;
  air_temp_c: number | null;
  /**
   * The session's coldest and warmest air, °C (the forecast window). When both
   * are known and differ, an air-rated wax is judged over the whole spread, so
   * one that covers only the warm end scores lower (the enhancement batch,
   * item 3). Absent, as on plans saved before, it is judged on air_temp_c alone.
   */
  air_temp_min_c?: number | null;
  air_temp_max_c?: number | null;
  snow_type: SnowType | null;
  snow_humidity_band: HumidityBand | null;
  air_humidity_band: HumidityBand | null;
  new_snow_cm: number | null;
};

export type Rule = {
  technique: "classic" | "skate" | null;
  mode: Mode | null;
  layer_role: string;
  snow_temp_min_c: number | null;
  snow_temp_max_c: number | null;
  snow_types: string[];
  snow_humidity_bands: string[];
  product_category: string;
  weight: number;
  notes: string | null;
};

export type Candidate = Product & {
  /** Set when the wax is in the skier's box. */
  user_product_id: string | null;
  amount_left: "full" | "half" | "low" | "empty" | null;
  price: number | null;
  currency: string | null;
  buy_url: string | null;
  /** The skier marked it Discontinued: it sorts below a wax of the same score. */
  discontinued?: boolean;
};

export type HistoryRow = {
  snow_temp_c: number | null;
  product_ids: string[];
  glide_rating: number | null;
  grip_rating: number | null;
  /** Lasted, 1 to 5 (the rating card's last row). */
  durability_rating?: number | null;
  /** Classic only: how the kick felt. */
  kick_feel?: "slipping" | "good" | "icing" | null;
  /** Where the glide, and on classic the grip, worked better: in the track or out of it (the rating card). */
  glide_track?: "in_track" | "out_of_track" | null;
  grip_track?: "in_track" | "out_of_track" | null;
};

export type Ski = { name: string; grind: string | null; grip_zone_cm: number | null } | null;

export type Request = {
  technique: "classic" | "skate";
  gripType: GripType;
  mode: Mode;
  /** Limit the temperature wax to one category, e.g. "liquid_glider", or "any". */
  family: string;
  conditions: Conditions;
  ski: Ski;
  /** Account → Your Preferences, Fluoro-free only: every plan treats fluoro as a race plan does. */
  fluoroFreeOnly?: boolean;
};

export type Fit = "great" | "good" | "workable";
export type Basis = "air" | "snow" | "snow_estimated";
export type Pick = {
  product: Candidate;
  score: number;
  fit: Fit;
  reasons: string[];
  /** Which temperature the wax was judged on (temperatureBasis); absent with no range or no temperature. */
  basis?: Basis;
  /** That temperature, °C. */
  t?: number;
  /** True when the temperature sits inside the wax's range (temperatureFit ≥ 0.8). */
  inRange?: boolean;
  /** Over the session's low to high air: true when both ends are inside the range; absent when not judged so. */
  coversDay?: boolean;
  /** One line on where the wax falls short today ("a bit warm for today's low of −9 °C"); absent when it doesn't. */
  offNote?: string;
};

export type LayerPlan = {
  role: string;
  zone: "glide" | "grip";
  categories: string[];
  pick: Pick | null;
  /**
   * False when nothing in the box suits today: no pick, or (for a layer that
   * is chosen by temperature) a pick whose range does not cover it. The plan
   * then leads with the shared waxes that do (the workflow review).
   */
  boxFits: boolean;
  /** Waxes from the catalogue that would beat the pick (or fill the gap); in range first when the box has none. */
  market: Pick[];
  /**
   * True when the pick covers today (for a layer chosen by temperature: in
   * range, over the whole day where the day's spread is known). Shown as
   * Best match; otherwise the pick is a Close fit. Absent on plans saved
   * before it existed, where boxFits says the same.
   */
  bestMatch?: boolean;
  /** Up to two more waxes from the box, next best, for a layer chosen by temperature. */
  others?: Pick[];
  note: string | null;
};

export type Step = { text: string; tools: string[] };
export type Gap = { kind: "wax" | "tool"; text: string };

export type Recommendation = {
  layers: LayerPlan[];
  procedure: { title: string; steps: Step[] }[];
  gaps: Gap[];
  warnings: string[];
  /** Grip: what to carry if the snow warms or cools. */
  carry: Pick[];
};

export const GLIDE_ROLES = ["cleaning", "base", "temperature", "top_coat", "powder"];
export const GRIP_ROLES = ["binder", "kick", "cover", "skin_care"];
const ROLE_ORDER = [...GLIDE_ROLES, ...GRIP_ROLES];

// ---------------------------------------------------------------------------
// Rules
// ---------------------------------------------------------------------------

export function ruleMatches(rule: Rule, req: Request): boolean {
  const c = req.conditions;
  if (rule.technique && rule.technique !== req.technique) return false;
  if (rule.mode && rule.mode !== req.mode) return false;
  const t = c.snow_temp_c;
  if (rule.snow_temp_min_c !== null && (t === null || t < rule.snow_temp_min_c)) return false;
  if (rule.snow_temp_max_c !== null && (t === null || t > rule.snow_temp_max_c)) return false;
  if (rule.snow_types.length && (!c.snow_type || !rule.snow_types.includes(c.snow_type))) return false;
  if (rule.snow_humidity_bands.length && (!c.snow_humidity_band || !rule.snow_humidity_bands.includes(c.snow_humidity_band))) {
    return false;
  }
  // Grip layers only exist on skis that take them.
  const role = rule.layer_role;
  if (["binder", "kick", "cover"].includes(role) && !(req.technique === "classic" && req.gripType === "waxable")) return false;
  if (role === "skin_care" && !(req.technique === "classic" && req.gripType === "skin")) return false;
  return true;
}

/** A rule's note belongs to its wax category: shown only when the layer's wax is of that kind. */
type RuleNote = { category: string; text: string };

/**
 * The layer's note is the one written for the wax it names. It used to be the
 * first note of any matching rule, so "Quick option without an iron" (a paste
 * or liquid glide rule's) sat under a glide layer whose pick was an ironed wax.
 */
export function noteFor(notes: RuleNote[], category: string | undefined): string | null {
  return notes.find((n) => n.category === category)?.text ?? null;
}

/** The plan's layers and, for each, its wax categories with their weights. */
export function layersFor(rules: Rule[], req: Request): { role: string; weights: Map<string, number>; notes: RuleNote[] }[] {
  const byRole = new Map<string, { weights: Map<string, number>; notes: RuleNote[] }>();
  for (const r of rules) {
    if (!ruleMatches(r, req)) continue;
    const entry = byRole.get(r.layer_role) ?? { weights: new Map<string, number>(), notes: [] as RuleNote[] };
    entry.weights.set(r.product_category, Math.max(entry.weights.get(r.product_category) ?? 0, r.weight));
    if (r.notes) entry.notes.push({ category: r.product_category, text: r.notes });
    byRole.set(r.layer_role, entry);
  }
  // A cover only makes sense over klister.
  const kick = byRole.get("kick");
  if (byRole.has("cover") && !(kick && topCategory(kick.weights) === "klister")) byRole.delete("cover");
  // The skier asked for one kind of glide wax: keep only that for the temperature layer.
  const temp = byRole.get("temperature");
  if (temp && req.family !== "any") {
    temp.weights = new Map([[req.family, 2]]);
  }
  return ROLE_ORDER.filter((r) => byRole.has(r)).map((role) => ({ role, ...byRole.get(role)! }));
}

const topCategory = (w: Map<string, number>) => [...w.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

const deg = (n: number) => `${n > 0 ? "+" : ""}${n}`.replace("-", "−");

/** 1 when the snow temperature sits well inside the wax's range, falling to 0 four degrees outside it. */
export function temperatureFit(p: { temp_min_c: number | null; temp_max_c: number | null }, t: number | null): number | null {
  if (t === null) return null;
  const min = p.temp_min_c === null ? null : Number(p.temp_min_c);
  const max = p.temp_max_c === null ? null : Number(p.temp_max_c);
  if (min === null && max === null) return null;
  const lo = min ?? -40;
  const hi = max ?? 0;
  if (t < lo) return Math.max(0, 1 - (lo - t) / 4);
  if (t > hi) return Math.max(0, 1 - (t - hi) / 4);
  // Inside the range: best in the middle, still good at the edges.
  const width = Math.max(1, hi - lo);
  const fromEdge = Math.min(t - lo, hi - t);
  return 0.8 + 0.2 * Math.min(1, fromEdge / (width / 2));
}

/**
 * Which temperature a wax is judged on today, and its range for it.
 *
 * Most skiers cannot measure the snow, and every maker in the shared
 * catalogue prints an AIR range, so air is the default: the forecast's air
 * temperature against the printed range. Snow is used only when both sides
 * are real: the skier measured the snow (typed it in rather than keeping the
 * forecast's estimate) and the wax has a snow range (a snow-rated brand's
 * label, or the skier's own Your snow range). A wax with a snow range but no
 * air range falls back to the estimated snow temperature, marked as such,
 * rather than being judged on nothing. On old or transformed snow a wax with
 * a second range is judged by that one, on either basis.
 */
export function temperatureBasis(
  p: Candidate,
  c: Conditions,
): { basis: "snow" | "air"; estimated: boolean; t: number; range: { temp_min_c: number | null; temp_max_c: number | null; old: boolean } } | null {
  const snow = rangeFor(p, c.snow_type);
  const hasSnow = snow.temp_min_c !== null || snow.temp_max_c !== null;
  // A snow-rated brand's printed range is a snow range (already in temp_*), so only an air-rated label gives an air range.
  const air =
    p.brand.temperature_basis === "air"
      ? rangeFor(
          {
            temp_min_c: p.published_temp_min_c,
            temp_max_c: p.published_temp_max_c,
            old_temp_min_c: p.old_published_temp_min_c ?? null,
            old_temp_max_c: p.old_published_temp_max_c ?? null,
          },
          c.snow_type,
        )
      : null;
  const hasAir = air !== null && (air.temp_min_c !== null || air.temp_max_c !== null);
  const measured = c.snow_temp_c !== null && c.snow_temp_estimated === false;

  if (hasSnow && measured) return { basis: "snow", estimated: false, t: c.snow_temp_c!, range: snow };
  if (hasAir && c.air_temp_c !== null) return { basis: "air", estimated: false, t: c.air_temp_c, range: air! };
  if (hasSnow && c.snow_temp_c !== null) return { basis: "snow", estimated: true, t: c.snow_temp_c, range: snow };
  return null;
}

function historyBoost(p: Candidate, zone: "glide" | "grip", t: number | null, history: HistoryRow[]): { boost: number; reason: string | null } {
  if (t === null) return { boost: 0, reason: null };
  const ratings = history
    .filter((h) => h.snow_temp_c !== null && Math.abs(h.snow_temp_c - t) <= 3 && h.product_ids.includes(p.id))
    .map((h) => (zone === "glide" ? h.glide_rating : h.grip_rating))
    .filter((r): r is number => r !== null);
  if (!ratings.length) return { boost: 0, reason: null };
  const avg = ratings.reduce((s, r) => s + r, 0) / ratings.length;
  return {
    boost: 0.1 * (avg - 3), // a 5 adds 0.2, a 1 takes 0.2 away
    reason: `you rated it ${avg.toFixed(1)}/5 in similar snow (${ratings.length}×)`,
  };
}

/** Past sessions in snow within 3 °C of today that used this wax: the window every history note uses. */
function similar(p: Candidate, t: number, history: HistoryRow[]): HistoryRow[] {
  return history.filter((h) => h.snow_temp_c !== null && Math.abs(h.snow_temp_c - t) <= 3 && h.product_ids.includes(p.id));
}

/**
 * How well the wax lasted in similar snow (the workflow review, item 17).
 * Half the weight of a glide or grip rating: it says how long a wax works,
 * not whether it is the right one for the temperature.
 */
export function durabilityBoost(p: Candidate, t: number | null, history: HistoryRow[]): { boost: number; reason: string | null } {
  if (t === null) return { boost: 0, reason: null };
  const lasted = similar(p, t, history)
    .map((h) => h.durability_rating ?? null)
    .filter((r): r is number => r !== null);
  if (!lasted.length) return { boost: 0, reason: null };
  const avg = lasted.reduce((s, r) => s + r, 0) / lasted.length;
  return {
    boost: 0.05 * (avg - 3), // a 5 adds 0.1, a 1 takes 0.1 away
    reason: `lasted ${avg.toFixed(1)}/5 in similar snow (${lasted.length}×)`,
  };
}

/**
 * In the track or out of it (the owner's choice A, 8 December 2026). The
 * planner does not ask where the skier will ski, so the technique stands in:
 * classic is skied in the track, skate in the skating lane (out of it). A wax
 * whose glide, or on classic whose grip, worked better where today's skiing
 * is gets a small lift, and one that worked better elsewhere a small drop:
 * at most 0.05, half of Lasted, as the place is guessed, not asked.
 */
export function trackBoost(
  p: Candidate,
  zone: "glide" | "grip",
  technique: Request["technique"],
  t: number | null,
  history: HistoryRow[],
): { boost: number; reason: string | null } {
  if (t === null) return { boost: 0, reason: null };
  if (zone === "grip" && technique !== "classic") return { boost: 0, reason: null };
  const want = technique === "classic" ? "in_track" : "out_of_track";
  const said = similar(p, t, history)
    .map((h) => (zone === "glide" ? h.glide_track : h.grip_track) ?? null)
    .filter((w): w is "in_track" | "out_of_track" => w !== null);
  if (!said.length) return { boost: 0, reason: null };
  const n = said.length;
  const here = said.filter((w) => w === want).length;
  const net = here - (n - here);
  if (net === 0) return { boost: 0, reason: null };
  const better = net > 0 ? want : want === "in_track" ? "out_of_track" : "in_track";
  const k = net > 0 ? here : n - here;
  const verb = zone === "glide" ? "glided" : "gripped";
  return {
    boost: (0.05 * net) / n,
    reason: `${verb} better ${better === "in_track" ? "in the track" : "out of the track"} (${n === 1 ? "last time" : `${k} of ${n} times`})`,
  };
}

/**
 * How the kick felt in similar snow with this grip wax on (the workflow
 * review, item 18): a wax that slipped or iced there is marked down, one
 * that held well is lifted, by the share of sessions each way. Kick and
 * cover layers only: they are what the foot stands on.
 */
export function kickBoost(p: Candidate, t: number | null, history: HistoryRow[]): { boost: number; reason: string | null } {
  if (t === null) return { boost: 0, reason: null };
  const felt = similar(p, t, history)
    .map((h) => h.kick_feel ?? null)
    .filter((k): k is "slipping" | "good" | "icing" => k !== null);
  if (!felt.length) return { boost: 0, reason: null };
  const n = felt.length;
  const count = (k: string) => felt.filter((f) => f === k).length;
  const good = count("good");
  const slipped = count("slipping");
  const iced = count("icing");
  const times = (k: number) => (n === 1 ? "last time" : `${k} of ${n} times`);
  const reason =
    slipped >= iced && slipped > 0
      ? `slipped ${times(slipped)} in similar snow`
      : iced > 0
        ? `iced ${times(iced)} in similar snow`
        : `good kick ${times(good)} in similar snow`;
  return { boost: 0.15 * ((good - slipped - iced) / n), reason };
}

/**
 * Where a range falls short of one temperature, in a few words: "a bit warm
 * for today's low of −9 °C". A wax whose range starts above the temperature
 * is too warm for it; one that ends below it, too cold. Null when it covers it.
 */
export function offText(range: { temp_min_c: number | null; temp_max_c: number | null }, t: number, what: string): string | null {
  const lo = range.temp_min_c === null ? null : Number(range.temp_min_c);
  const hi = range.temp_max_c === null ? null : Number(range.temp_max_c);
  const by = lo !== null && t < lo ? lo - t : hi !== null && t > hi ? t - hi : 0;
  if (by <= 0) return null;
  const side = lo !== null && t < lo ? "warm" : "cold";
  return `${by <= 2 ? "a bit " : "too "}${side} for ${what} of ${deg(Math.round(t * 10) / 10)} °C`;
}

export function scoreProduct(
  p: Candidate,
  role: string,
  weights: Map<string, number>,
  req: Request,
  history: HistoryRow[],
): Pick | null {
  const c = req.conditions;
  const weight = weights.get(p.category);
  if (weight === undefined) return null;
  if (p.amount_left === "empty") return null;
  // Race-legal only: FIS and most national federations ban fluorinated wax.
  // The skier's Fluoro-free only setting holds every plan to the same rule.
  const fluoroFree = req.mode === "race" || req.fluoroFreeOnly === true;
  if (fluoroFree && (p.fluoro_status === "low" || p.fluoro_status === "high")) return null;

  const reasons: string[] = [];
  const zone: "glide" | "grip" = GRIP_ROLES.includes(role) ? "grip" : "glide";
  const maxWeight = Math.max(...weights.values());

  // Temperature matters most for the temperature wax and the kick wax; base,
  // cleaning and top coats are often all-round.
  const tempCritical = TEMP_CRITICAL.includes(role);
  // Air by default, snow when the skier measured it and the wax has a snow range (temperatureBasis).
  const tb = temperatureBasis(p, c);
  const tf = tb ? temperatureFit(tb.range, tb.t) : null;
  let score: number;
  // The day's spread, judged on air only: the low and high are air temperatures.
  const lowT = c.air_temp_min_c ?? null;
  const highT = c.air_temp_max_c ?? null;
  const spread = tb !== null && tf !== null && tb.basis === "air" && lowT !== null && highT !== null && highT > lowT;
  let coversDay: boolean | undefined;
  let offNote: string | undefined;
  if (tb === null || tf === null) {
    score = tempCritical ? 0.35 : 0.65;
    if (tempCritical) reasons.push("no temperature range on record");
  } else {
    score = tf;
    const r = tb.range;
    if (spread) {
      const fLow = temperatureFit(r, lowT)!;
      const fHigh = temperatureFit(r, highT)!;
      // The now, the low and the high count alike: a wax that misses either end is a close fit, not the best.
      score = (tf + fLow + fHigh) / 3;
      coversDay = tf >= 0.8 && fLow >= 0.8 && fHigh >= 0.8;
      offNote = offText(r, lowT, "today's low") ?? offText(r, highT, "today's high") ?? offText(r, tb.t, "today") ?? undefined;
    } else if (tf < 0.8) {
      offNote = offText(r, tb.t, tb.basis === "air" ? "today's air" : "today's snow") ?? undefined;
    }
    const which = tb.basis === "air" ? "air" : tb.estimated ? "snow (estimated)" : "snow, as you measured it";
    const range = `${r.old ? "old-snow " : ""}${tb.basis} range ${r.temp_max_c === null ? "…" : deg(Number(r.temp_max_c))} to ${r.temp_min_c === null ? "…" : deg(Number(r.temp_min_c))} °C`;
    reasons.push(tf >= 0.8 ? `${range} covers ${deg(tb.t)} °C ${which}` : `${range}, a little off ${deg(tb.t)} °C ${which}`);
    if (!tempCritical) score = 0.5 + score / 2;
  }

  // All eight ticked says "any snow", like an empty list: no lift, no penalty.
  if (c.snow_type && narrows(p.snow_types, SNOW_TYPES)) {
    if (p.snow_types.includes(c.snow_type)) {
      score += 0.1;
      reasons.push("made for this snow type");
    } else score -= 0.1;
  }
  if (c.snow_humidity_band && narrows(p.humidity_bands, HUMIDITY_BANDS)) {
    if (p.humidity_bands.includes(c.snow_humidity_band)) {
      score += 0.05;
      reasons.push(`${c.snow_humidity_band} snow`);
    } else score -= 0.05;
  }
  if (p.layer_roles.length && p.layer_roles.includes(role)) score += 0.03;
  // The category the rules prefer gets a small lead (e.g. synthetic for race).
  score -= 0.1 * (1 - weight / maxWeight);
  if (fluoroFree && p.fluoro_status === "unknown") {
    score -= 0.05;
    reasons.push(req.mode === "race" ? "fluoro status not recorded — check it's race-legal" : "fluoro status not recorded — check it's fluoro-free");
  }
  if (p.amount_left === "low") reasons.push("running low");

  const h = historyBoost(p, zone, c.snow_temp_c, history);
  score += h.boost;
  if (h.reason) reasons.push(h.reason);
  const d = durabilityBoost(p, c.snow_temp_c, history);
  score += d.boost;
  if (d.reason) reasons.push(d.reason);
  const tr = trackBoost(p, zone, req.technique, c.snow_temp_c, history);
  score += tr.boost;
  if (tr.reason) reasons.push(tr.reason);
  if (req.technique === "classic" && (role === "kick" || role === "cover")) {
    const k = kickBoost(p, c.snow_temp_c, history);
    score += k.boost;
    if (k.reason) reasons.push(k.reason);
  }

  score = Math.max(0, Math.min(1.2, score));
  const fit: Fit = score >= 0.8 ? "great" : score >= 0.55 ? "good" : "workable";
  if (score < 0.3) return null;
  const basis: Basis | undefined = tb === null || tf === null ? undefined : tb.basis === "air" ? "air" : tb.estimated ? "snow_estimated" : "snow";
  return {
    product: p,
    score: Math.round(score * 100) / 100,
    fit,
    reasons,
    ...(basis ? { basis, t: tb!.t, inRange: tf! >= 0.8 } : {}),
    ...(coversDay !== undefined ? { coversDay } : {}),
    ...(offNote ? { offNote } : {}),
  };
}

// ---------------------------------------------------------------------------
// The graphite base
// ---------------------------------------------------------------------------

/**
 * Snow on which an everyday plan adds a graphite base under the day's glide
 * wax (the owner's trigger, 20 December 2026): dirty, icy, old or man-made.
 */
export const GRAPHITE_SNOW: SnowType[] = ["dirty", "icy", "transformed", "man_made"];
const GRAPHITE_SNOW_WORD: Record<string, string> = { dirty: "dirty", icy: "icy", transformed: "old", man_made: "man-made" };

/**
 * Why today calls for a graphite base, or null: a race plan always (its maker
 * uses it under every race wax); an everyday plan only on GRAPHITE_SNOW,
 * since a second ironed layer is otherwise more work for little gain.
 */
export function graphiteWanted(req: Request): "race" | SnowType | null {
  if (req.mode === "race") return "race";
  const t = req.conditions.snow_type;
  return t && GRAPHITE_SNOW.includes(t) ? t : null;
}

/**
 * The plan's one line on why the base goes on first (the owner asked for the
 * explanation). Most marked waxes are graphite; a black base made with
 * molybdenum instead (Vauhti RACE LDR Black) is called a base wax.
 */
export function graphiteNote(why: "race" | SnowType, graphite = true): string {
  const first = `${graphite ? "Graphite base" : "Base wax"}: iron it in first, then the day's glide wax on top.`;
  if (why === "race") return `${first} It seals off the old wax, helps the day's wax hold and repels dirt; its maker makes it to go under a race wax.`;
  return `${first} On ${GRAPHITE_SNOW_WORD[why] ?? why} snow its hard, dirt-repelling layer keeps the glide longer and helps the day's wax hold.`;
}

/**
 * Whether a marked base suits today's temperature (the owner's call, 20
 * December 2026): several are made for cold snow only (Rex Original Black,
 * Rode, Star MAP Black), and one is not put under the wax on a warmer day. A
 * wax with no printed range (Skigo FFT Graphite) suits every day.
 */
export function graphiteReaches(p: Candidate, c: Conditions): boolean {
  const tb = temperatureBasis(p, c);
  if (!tb) return true;
  const { temp_min_c: lo, temp_max_c: hi } = tb.range;
  return (lo === null || tb.t >= lo) && (hi === null || tb.t <= hi);
}

/** The base layer as a marked wax from the box; null when none of them scores (fluoro, for one). */
function graphiteLayer(
  graphite: Candidate[],
  weights: Map<string, number>,
  req: Request,
  history: HistoryRow[],
  why: "race" | SnowType,
): LayerPlan | null {
  const top = Math.max(1, ...weights.values());
  const picks = graphite
    .map((p) => scoreProduct(p, "base", new Map([...weights, [p.category, top]]), req, history))
    .filter((x): x is Pick => x !== null)
    .sort((a, b) => b.score - a.score || (a.product.id < b.product.id ? -1 : 1));
  const pick = picks[0];
  if (!pick) return null;
  const graphiteWax = /graphit/i.test(pick.product.name);
  pick.reasons.unshift(`${graphiteWax ? "graphite base" : "base wax"}, under the day's glide wax`);
  return {
    role: "base",
    zone: "glide",
    categories: [pick.product.category],
    pick,
    boxFits: true,
    market: [],
    bestMatch: true,
    others: [],
    note: graphiteNote(why, graphiteWax),
  };
}

/** The layers chosen mostly by temperature; base, cleaning and top coats are often all-round. */
export const TEMP_CRITICAL = ["temperature", "kick", "cover"];

// ---------------------------------------------------------------------------
// The plan
// ---------------------------------------------------------------------------

export function recommend(
  req: Request,
  rules: Rule[],
  box: Candidate[],
  catalogue: Candidate[],
  history: HistoryRow[],
  ownedTools: Set<string>,
): Recommendation {
  const warnings: string[] = [];
  const gaps: Gap[] = [];
  const c = req.conditions;
  if (c.snow_temp_c === null && c.air_temp_c === null) warnings.push("No temperature: waxes are chosen without a temperature match.");

  // A graphite base under the day's glide wax, when the box has one and today calls for it.
  const graphiteWhy = graphiteWanted(req);
  const graphiteBox = graphiteWhy ? box.filter((p) => p.graphite_base && p.amount_left !== "empty" && graphiteReaches(p, c)) : [];
  const useGraphite = graphiteBox.length > 0;
  const planned = layersFor(rules, req);
  if (useGraphite && !planned.some((l) => l.role === "base")) {
    planned.push({ role: "base", weights: new Map(), notes: [] });
    planned.sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role));
  }

  // The base picked, if any: it goes under the day's wax, never in its place.
  let baseId: string | null = null;
  const layers: LayerPlan[] = planned.map(({ role, weights, notes }) => {
    if (useGraphite && role === "base") {
      const g = graphiteLayer(graphiteBox, weights, req, history, graphiteWhy!);
      if (g) {
        baseId = g.pick!.product.id;
        return g;
      }
    }
    const rank = (list: Candidate[]) =>
      list
        .filter((p) => p.id !== baseId)
        .map((p) => scoreProduct(p, role, weights, req, history))
        .filter((x): x is Pick => x !== null)
        // Ties are broken by the wax's id: a fixed order that says nothing about
        // brand or price. Price used to break ties, which put brands with no
        // stored price (and prices from one shop, in one currency) last, and
        // name order would always put the same brands first.
        .sort(
          (a, b) =>
            b.score - a.score ||
            // A discontinued wax gives way to another of the same score: use it sparingly.
            Number(a.product.discontinued ?? false) - Number(b.product.discontinued ?? false) ||
            (a.product.id < b.product.id ? -1 : a.product.id > b.product.id ? 1 : 0),
        );
    const ranked = rank(box);
    const pick = ranked[0] ?? null;
    const ownedIds = new Set(box.map((b) => b.id));
    const boxFits = pick !== null && (!TEMP_CRITICAL.includes(role) || pick.inRange === true);
    const bestMatch = boxFits && (!TEMP_CRITICAL.includes(role) || pick!.coversDay !== false);
    // Close fits: the next two from the box, for a layer chosen by temperature only.
    const others = TEMP_CRITICAL.includes(role) ? ranked.slice(1, 3) : [];
    const better = rank(catalogue.filter((p) => !ownedIds.has(p.id))).filter((m) => !pick || m.score > pick.score + 0.05);
    // Nothing in the box covers today: offer the shared waxes that do, when there are any.
    const covering = better.filter((m) => m.inRange === true);
    const market = (!boxFits && TEMP_CRITICAL.includes(role) && covering.length > 0 ? covering : better).slice(0, 3);
    const zone: "glide" | "grip" = GRIP_ROLES.includes(role) ? "grip" : "glide";
    // Fluoro-free only: the fluoro type cannot be picked, so it is not named as one to look for.
    const categories = [...weights.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([k]) => k)
      .filter((k) => !(req.fluoroFreeOnly && k === "fluorocarbon"));
    if (!pick) gaps.push({ kind: "wax", text: `${ROLE_TEXT[role] ?? role}: nothing suitable in your box (${categories.map((k) => CATEGORY_TEXT[k] ?? k).join(" or ")}).` });
    return { role, zone, categories, pick, boxFits, market, bestMatch, others, note: noteFor(notes, pick?.product.category ?? categories[0]) };
  });

  if (!layers.some((l) => l.role === "temperature")) warnings.push("No glide layer matched the rules. Check the rules table.");
  structureWarnings(req, warnings);

  // Grip: the next warmer and colder kick wax, to carry in a pocket.
  const carry: Pick[] = [];
  const kick = layers.find((l) => l.role === "kick");
  if (kick?.pick && (c.snow_temp_c !== null || c.air_temp_c !== null)) {
    const others = box.filter((p) => (p.category === "hardwax" || p.category === "klister") && p.id !== kick.pick!.product.id && p.amount_left !== "empty");
    // Warmer or colder by the same range each wax is judged on today (air, usually).
    const mid = (p: Candidate) => {
      const r = temperatureBasis(p, c)?.range ?? rangeFor(p, c.snow_type);
      return ((r.temp_min_c ?? -20) + (r.temp_max_c ?? 0)) / 2;
    };
    const current = mid(kick.pick.product);
    const warmer = others.filter((p) => mid(p) > current).sort((a, b) => mid(a) - mid(b))[0];
    const colder = others.filter((p) => mid(p) < current).sort((a, b) => mid(b) - mid(a))[0];
    for (const [p, why] of [
      [warmer, "if it slips as the day warms"],
      [colder, "if it ices or the snow cools"],
    ] as const) {
      if (p) carry.push({ product: p, score: 0, fit: "workable", reasons: [why] });
    }
  }

  const procedure = buildProcedure(req, layers, ownedTools, gaps);
  return { layers, procedure, gaps, warnings, carry };
}

function structureWarnings(req: Request, warnings: string[]) {
  const grind = req.ski?.grind?.toLowerCase() ?? "";
  const t = req.conditions.snow_type;
  const wetOrCoarse = t === "wet" || t === "transformed" || req.conditions.snow_humidity_band === "wet";
  const coldFine = (t === "falling" || t === "fresh_set" || t === "fine_grained") && (req.conditions.snow_temp_c ?? 0) <= -8;
  if (/fine|cold|linear/.test(grind) && wetOrCoarse) {
    warnings.push(`${req.ski!.name} has a ${req.ski!.grind} grind; on wet or coarse snow, add rills or use a pair with a medium–coarse structure.`);
  }
  if (/coarse|wet|warm/.test(grind) && coldFine) {
    warnings.push(`${req.ski!.name} has a ${req.ski!.grind} grind; on cold fine snow a finer structure will glide better.`);
  }
}

const ROLE_TEXT: Record<string, string> = {
  cleaning: "Cleaning",
  base: "Base layer",
  temperature: "Glide wax",
  top_coat: "Top coat",
  powder: "Powder",
  binder: "Grip binder",
  kick: "Kick wax",
  cover: "Cover layer",
  skin_care: "Skin care",
};

const CATEGORY_TEXT: Record<string, string> = {
  base_prep: "base/prep wax",
  base_cleaner: "base cleaner",
  hydrocarbon: "hydrocarbon wax",
  synthetic: "fluoro-free performance wax",
  liquid_glider: "liquid glide",
  paste_glider: "paste glider",
  top_coat: "top coat",
  powder: "powder",
  fluorocarbon: "fluoro wax",
  binder: "binder",
  hardwax: "hardwax",
  klister: "klister",
  skin_care: "skin wax or spray",
  skin_cleaner: "skin cleaner",
};

export { ROLE_TEXT, CATEGORY_TEXT };

// ---------------------------------------------------------------------------
// Procedure
// ---------------------------------------------------------------------------

/** Owned-tool keys look like "brush:brass" or "groove_scraper:". */
export const toolKey = (type: string, subType: string | null) => `${type}:${subType ?? ""}`;

function buildProcedure(req: Request, layers: LayerPlan[], tools: Set<string>, gaps: Gap[]) {
  const has = (type: string, sub?: string) =>
    [...tools].some((k) => k.startsWith(`${type}:`) && (sub === undefined || k === `${type}:${sub}`));
  const missing = new Set<string>();
  const need = (what: string, ok: boolean) => {
    if (!ok) missing.add(what);
    return ok;
  };
  const name = (l: LayerPlan) => (l.pick ? `${l.pick.product.brand.name} ${l.pick.product.name}` : `a ${CATEGORY_TEXT[l.categories[0]] ?? l.categories[0]}`);
  const ironTemp = (l: LayerPlan, fallback: number) => l.pick?.product.iron_temp_c ?? fallback;

  const iron = has("iron");
  const plexi = has("scraper", "plexi");
  const groove = has("groove_scraper");
  const stiff = has("brush", "brass") ? "brass" : has("brush", "steel") ? "steel" : has("brush", "combi") ? "combi (metal side)" : null;
  const nylon = has("brush", "nylon") || has("brush", "combi");
  const horse = has("brush", "horsehair");
  const rotoNylon = has("roto_brush", "nylon");
  const rotoHorse = has("roto_brush", "horsehair");
  const roto = rotoNylon || rotoHorse;
  const rotoPair = rotoNylon && rotoHorse ? "nylon then horsehair" : rotoNylon ? "nylon" : "horsehair";
  // Wax layers a nylon or horsehair roto already brushed in their own steps (a liquid
  // glide): the roto finish at the end is for the others, so it is not done twice.
  let waxLayers = 0;
  let rotoBrushed = 0;
  const cork = has("cork") || has("roto_brush", "cork");
  // Two wool roto brushes: short hair loads and applies a hard block (Swix's TS
  // Turbo steps); long hair polishes after a liquid glide or a block wax.
  const woolShort = has("roto_brush", "wool");
  const woolLong = has("roto_brush", "wool_long");
  const fleece = has("roto_brush", "fleece");
  // A polishing roto buffs like the long-hair wool and the fleece (the owner's call).
  const polishingRoto = has("roto_brush", "polishing");
  const wool = woolShort || woolLong;
  const woolBrush = woolShort ? "short-hair wool roto brush" : "long-hair wool roto brush";
  const woolPolish: Step = {
    text: "Polish with the long-hair wool roto brush, light pressure, about 1,500–2,000 RPM, tip to tail, until the base has an even sheen.",
    tools: ["Roto brush, wool (long hair)"],
  };
  // A wax made for roto wool (Swix TS Turbo), in Swix's own steps: no iron, no scraping.
  const rotoWool = (n: string): Step[] => [
    { text: `Load the ${woolBrush}: touch the block of ${n} to the spinning brush (about 1500 RPM) for a few seconds.`, tools: ["Roto brush, wool"] },
    { text: `Run the ${woolBrush} along the base with light pressure (about 1500 RPM), back and forth from tip to tail.`, tools: ["Roto brush, wool"] },
    { text: "Repeat both steps twice.", tools: [] },
    ...(woolLong && woolShort ? [woolPolish] : []),
  ];
  const byWool = (l: LayerPlan) => !!l.pick?.product.roto_wool && need("Roto brush, wool (short hair)", wool);
  const fibertex = has("fibertex");
  const profile = has("profile") || has("vise");
  const heat = has("heat_gun");
  const rills = has("structure_tool");
  const warm = (req.conditions.snow_temp_c ?? -10) > -4;

  const scrapeBrush = (): Step[] => [
    {
      text: `Scrape with ${need("Plexi scraper", plexi) ? "the plexi scraper" : "a plexi scraper"} in long tip-to-tail strokes${groove ? " and clear the groove with the groove scraper" : ""}.`,
      tools: ["Plexi scraper", ...(groove ? ["Groove scraper"] : [])],
    },
    {
      text: [
        stiff ? `${stiff} brush 10 strokes` : null,
        nylon ? "nylon brush 10–15 strokes" : null,
        horse ? "horsehair to finish" : null,
      ]
        .filter(Boolean)
        .join(", ")
        .replace(/^./, (s) => s.toUpperCase()) + (stiff || nylon || horse ? ", always tip to tail." : "Brush tip to tail until the structure shows."),
      tools: [stiff ? "Metal brush" : "", nylon ? "Nylon brush" : "", horse ? "Horsehair brush" : ""].filter(Boolean),
    },
  ];
  if (!stiff && !nylon) missing.add("Nylon brush");

  const glide: Step[] = [];
  const grip: Step[] = [];
  if (profile) glide.push({ text: "Clamp the skis base-up in the profile or vise.", tools: ["Waxing profile"] });
  if (req.technique === "classic" && req.gripType === "waxable") {
    glide.push({
      text: `Mark the grip zone${req.ski?.grip_zone_cm ? ` (${req.ski.grip_zone_cm} cm)` : ""} and keep every glide product off it.`,
      tools: [],
    });
  }

  for (const l of layers.filter((x) => x.zone === "glide")) {
    const n = name(l);
    switch (l.role) {
      case "cleaning": {
        // A hot scrape is for a soft cleaning WAX (base prep). A liquid cleaner such as
        // Vauhti Clean & Glide is wiped on and left to dry: never ironed or scraped (the
        // owner caught "Hot scrape: iron in CLEAN & GLIDE"). With nothing picked, the
        // layer's first category decides.
        const waxToScrape = l.pick ? l.pick.product.category === "base_prep" && l.pick.product.form !== "liquid" : l.categories[0] === "base_prep";
        if (waxToScrape && need("Wax iron", iron)) {
          glide.push({ text: `Hot scrape: iron in ${n} at ${ironTemp(l, 120)} °C and scrape it off while still warm, to lift dirt and old wax.`, tools: ["Wax iron", "Plexi scraper"] });
        } else {
          glide.push({ text: `Clean the base with ${n}, then let it dry 10 minutes.`, tools: [] });
        }
        if (stiff) glide.push({ text: `Open the structure with the ${stiff} brush, tip to tail.`, tools: ["Metal brush"] });
        break;
      }
      case "base":
      case "temperature": {
        waxLayers++;
        if (byWool(l)) {
          glide.push(...rotoWool(n));
          break;
        }
        const liquid = l.pick?.product.form === "liquid" || l.pick?.product.category === "liquid_glider" || l.pick?.product.category === "paste_glider";
        const buffer = woolLong ? "long-hair wool roto brush" : fleece ? "roto fleece" : polishingRoto ? "polishing roto brush" : null;
        if (liquid && buffer && l.pick?.product.category !== "paste_glider") {
          // A liquid glide buffed in with a long-hair wool roto or a roto fleece (the owner's
          // research; Swix School's "Apply Swix HS liquid glider using roto fleece"): dry fully,
          // buff, then a nylon (or horsehair) brush and a wipe.
          glide.push({ text: `Apply a thin, even coat of ${n} with a felt applicator; let it dry completely, 10–20 minutes.`, tools: [] });
          glide.push({
            text: `Buff it in with the ${buffer}: light to medium pressure, about 1,500–2,000 RPM, turning from tip to tail, along the whole base.`,
            tools: [woolLong ? "Roto brush, wool (long hair)" : fleece ? "Roto fleece" : "Roto brush, polishing"],
          });
          if (roto) {
            // The roto brushes it out instead of a hand brush (the owner's call): never brushed twice.
            glide.push({ text: `Brush with the roto brush (${rotoPair}), light pressure, moderate speed, tip to tail, then wipe away the residue with fiberlene.`, tools: ["Roto brush"] });
            rotoBrushed++;
          } else {
            glide.push({ text: `Polish with ${nylon ? "the nylon" : horse ? "the horsehair" : "a nylon"} brush, then wipe away the residue with fiberlene.`, tools: [] });
          }
        } else if (liquid && roto && l.pick?.product.category !== "paste_glider") {
          // A dried liquid glide brushed out with the nylon then horsehair roto, in place of the hand brush.
          glide.push({ text: `Apply a thin, even coat of ${n}; let it dry completely, 10–15 minutes.`, tools: [] });
          glide.push({ text: `${cork ? "Cork it in, then brush with" : "Brush with"} the roto brush (${rotoPair}), 5–6 passes each, light pressure, moderate speed, tip to tail.`, tools: ["Roto brush"] });
          rotoBrushed++;
        } else if (liquid) {
          glide.push({ text: `Apply a thin, even coat of ${n}; let it dry 10–15 minutes.`, tools: [] });
          glide.push({ text: `${cork ? "Cork it in, then" : "Then"} ${horse || nylon ? `brush with ${horse ? "horsehair" : "nylon"}` : "polish with fibertex"}.`, tools: [] });
        } else if (need("Wax iron", iron)) {
          glide.push({ text: `Crayon or drip ${n} along the base and iron it in at ${ironTemp(l, l.role === "base" ? 130 : 120)} °C: one slow, steady pass, never stopping.`, tools: ["Wax iron"] });
          glide.push({ text: `Let the skis cool to room temperature (${req.mode === "race" ? "30 minutes or more" : "15–20 minutes"}).`, tools: [] });
          glide.push(...scrapeBrush());
        } else {
          glide.push({ text: `Rub ${n} on and cork it in hard; without an iron it will wear off sooner.`, tools: [] });
        }
        break;
      }
      case "top_coat":
      case "powder":
        waxLayers++;
        if (byWool(l)) {
          glide.push(...rotoWool(n));
          break;
        }
        glide.push({ text: `Top coat: apply ${n} thinly, let it dry, ${cork ? "cork it in, " : ""}then ${horse ? "horsehair" : "nylon"} brush and ${fibertex ? "polish with fibertex" : "finish with a light brush"}.`, tools: [] });
        break;
    }
  }

  if (roto && waxLayers > rotoBrushed) {
    glide.push({ text: `Finish with the roto brush (${rotoPair}), 5–6 passes each, at moderate speed, tip to tail.`, tools: ["Roto brush"] });
  }
  if (warm && (req.conditions.snow_type === "wet" || req.conditions.snow_type === "transformed")) {
    glide.push(
      rills
        ? { text: "Add rills with the structure tool (0.75–1 mm insert), tip and tail, after brushing.", tools: ["Structure tool"] }
        : { text: "Wet, coarse snow: rills would help; a structure tool adds them.", tools: [] },
    );
  }

  for (const l of layers.filter((x) => x.zone === "grip")) {
    const n = name(l);
    const zoneLen = req.ski?.grip_zone_cm ? `${req.ski.grip_zone_cm} cm` : "the marked";
    switch (l.role) {
      case "binder":
        grip.push({ text: "Lightly sand the grip zone (100–120 grit) if it is smooth.", tools: [] });
        grip.push({
          text: iron ? `Iron in a thin layer of ${n} over ${zoneLen} zone; let it cool fully.` : `Rub on a thin layer of ${n}, warm it smooth${heat ? " with the heat gun" : ""}, let it cool.`,
          tools: iron ? ["Wax iron"] : [],
        });
        break;
      case "kick":
        if (l.pick?.product.category === "klister" || (!l.pick && l.categories[0] === "klister")) {
          grip.push({ text: `Warm the tube of ${n}; apply a thin herringbone or ladder pattern down each side of the groove in ${zoneLen} zone.`, tools: [] });
          grip.push({ text: `Smooth it ${heat ? "with the heat gun" : "with your thumb or the klister spatula"}, then let it set outside for 15 minutes.`, tools: heat ? ["Heat gun"] : [] });
        } else {
          grip.push({ text: `Crayon ${n} in thin layers over ${zoneLen} zone, ${cork ? "corking each smooth" : "rubbing each smooth"}.`, tools: cork ? ["Cork"] : [] });
          grip.push({ text: `Start with ${req.mode === "race" ? "4–6" : "3–4"} layers; let the skis cool outside before testing.`, tools: [] });
        }
        break;
      case "cover":
        grip.push({ text: `Once the klister is cold, add a thin cover of ${n} and cork it lightly — it stops new snow sticking.`, tools: cork ? ["Cork"] : [] });
        break;
      case "skin_care":
        grip.push({ text: `Brush loose snow and dirt off the skins; apply ${n} and let it dry before skiing.`, tools: [] });
        break;
    }
  }
  if (layers.some((l) => l.role === "kick")) {
    grip.push({ text: "On snow: slipping → add a layer or lengthen the zone (or go warmer); icing or sticking → scrape back or go colder.", tools: [] });
  }
  if (req.mode === "race" && layers.some((l) => l.role === "kick")) {
    grip.push({ text: "Race: test two set-ups on the course before the start, and keep the warmer wax in your pocket.", tools: [] });
  }

  for (const t of missing) gaps.push({ kind: "tool", text: `${t} — the procedure works around it, but it makes this easier.` });
  return [
    { title: "Glide", steps: glide },
    ...(grip.length ? [{ title: req.gripType === "skin" ? "Skins" : "Grip", steps: grip }] : []),
  ];
}
