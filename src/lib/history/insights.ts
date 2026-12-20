// Insights: what the history says about each wax. Pure, so it is testable;
// the page loads the sessions. A session's rating counts for every wax in
// that zone (cleaning aside), because a prep is judged as a whole.

export type InsightSession = {
  id: string;
  technique: "classic" | "skate";
  snow_temp_c: number | null;
  glide_rating: number | null;
  grip_rating: number | null;
  /** Lasted, 1 to 5, and (classic) how the kick felt; older sessions may have neither. */
  durability_rating?: number | null;
  kick_feel?: "slipping" | "good" | "icing" | null;
  /** Strava's moving pace as typed while rating, seconds per km; never calculated. */
  pace_s_per_km?: number | null;
  /** The waxes used, cleaning left out, by zone; `range` is the printed air range, colder end first. */
  waxes: { zone: "glide" | "grip"; name: string; range?: [number, number] | null }[];
  /** For the charts that read the day itself (insight-charts.ts). */
  occurred_at?: string;
  venue_name?: string | null;
  ski_name?: string | null;
  ski_category?: string | null;
  /** The air measured on the day, and the forecast's when the wax was chosen. */
  air_temp_c?: number | null;
  forecast_air_c?: number | null;
  /** A later day on an earlier wax job, not re-waxed: that job's id and this day's number. */
  carried_from?: string | null;
  carry_day?: number | null;
};

export type Zone = "glide" | "grip";

export type WaxPoint = { session: string; temp: number; rating: number };
export type WaxSpread = { name: string; points: WaxPoint[]; average: number };
export type Band = { key: string; label: string; min: number; max: number };
/** A wax's days in one band: its average, and how many days had each rating (`counts[n]`, 1 to 5). */
export type BandWax = { name: string; average: number; sessions: number; counts: number[] };
export type BandBest = ({ band: Band; name: string; average: number; sessions: number } | { band: Band; name: null }) & { waxes: BandWax[] };
export type Usage = { name: string; sessions: number };

/** Snow temperature bands, coldest first. min is inclusive, max exclusive. */
export const BANDS: Band[] = [
  { key: "cold", label: "Colder than −15 °C", min: -Infinity, max: -15 },
  { key: "c15", label: "−15 to −8 °C", min: -15, max: -8 },
  { key: "c8", label: "−8 to −3 °C", min: -8, max: -3 },
  { key: "c3", label: "−3 to 0 °C", min: -3, max: 0 },
  { key: "zero", label: "0 °C (wet snow)", min: 0, max: Infinity },
];

/** Enough rated sessions with a snow temperature for the charts to mean something. */
export const ENOUGH = 3;

export function ratingFor(s: InsightSession, zone: Zone): number | null {
  return zone === "glide" ? s.glide_rating : s.technique === "classic" ? s.grip_rating : null;
}

/**
 * Sessions that can be placed on a chart: freshly waxed, rated in this zone,
 * with a snow temperature. Later days on an old wax job are left out (shown
 * instead in holdUp), so a tired third day does not drag down a wax that is
 * great when fresh (the owner's call).
 */
export function rated(sessions: InsightSession[], zone: Zone): InsightSession[] {
  return sessions.filter((s) => !s.carry_day && ratingFor(s, zone) !== null && s.snow_temp_c !== null && s.waxes.some((w) => w.zone === zone));
}

export type HoldUp = { name: string; days: { day: number; average: number; sessions: number }[] };

/**
 * How each wax held up over the days skied on one wax job without re-waxing:
 * its average rating on day 1 (the wax job itself), day 2, day 3 and so on.
 * Only waxes with at least one later day, most days first.
 */
export function holdUp(sessions: InsightSession[], zone: Zone, limit = 8): HoldUp[] {
  const later = sessions.filter((s) => s.carry_day && s.carried_from && ratingFor(s, zone) !== null);
  const roots = new Set(later.map((s) => s.carried_from as string));
  const byId = new Map(sessions.map((s) => [s.id, s]));
  const by = new Map<string, Map<number, number[]>>();
  const add = (s: InsightSession, day: number) => {
    const r = ratingFor(s, zone);
    if (r === null) return;
    for (const name of new Set(s.waxes.filter((w) => w.zone === zone).map((w) => w.name))) {
      const days = by.get(name) ?? new Map<number, number[]>();
      days.set(day, [...(days.get(day) ?? []), r]);
      by.set(name, days);
    }
  };
  for (const id of roots) {
    const first = byId.get(id);
    if (first) add(first, 1);
  }
  for (const s of later) add(s, s.carry_day as number);
  return [...by.entries()]
    .filter(([, days]) => [...days.keys()].some((d) => d >= 2))
    .map(([name, days]) => ({
      name,
      days: [...days.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([day, r]) => ({ day, average: round1(r.reduce((t, x) => t + x, 0) / r.length), sessions: r.length })),
    }))
    .sort((a, b) => b.days.length - a.days.length || a.name.localeCompare(b.name))
    .slice(0, limit);
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Each wax's ratings across snow temperatures, most-rated first; at most `limit` waxes. */
export function spreads(sessions: InsightSession[], zone: Zone, limit = 8): WaxSpread[] {
  const by = new Map<string, WaxPoint[]>();
  for (const s of rated(sessions, zone)) {
    for (const name of new Set(s.waxes.filter((w) => w.zone === zone).map((w) => w.name))) {
      const list = by.get(name) ?? [];
      list.push({ session: s.id, temp: Number(s.snow_temp_c), rating: ratingFor(s, zone)! });
      by.set(name, list);
    }
  }
  return [...by.entries()]
    .map(([name, points]) => ({
      name,
      points: points.sort((a, b) => a.temp - b.temp),
      average: round1(points.reduce((t, p) => t + p.rating, 0) / points.length),
    }))
    .sort((a, b) => b.points.length - a.points.length || b.average - a.average || a.name.localeCompare(b.name))
    .slice(0, limit);
}

export function bandOf(temp: number): Band {
  return BANDS.find((b) => temp >= b.min && temp < b.max)!;
}

/**
 * The best-rated wax in each temperature band. Ties go to the wax rated more
 * often, then by name, so the answer never flickers between visits.
 */
export function bestByBand(sessions: InsightSession[], zone: Zone): BandBest[] {
  const list = rated(sessions, zone);
  return BANDS.map((band) => {
    const inBand = list.filter((s) => bandOf(Number(s.snow_temp_c)).key === band.key);
    const by = new Map<string, number[]>();
    for (const s of inBand) {
      for (const name of new Set(s.waxes.filter((w) => w.zone === zone).map((w) => w.name))) {
        by.set(name, [...(by.get(name) ?? []), ratingFor(s, zone)!]);
      }
    }
    const waxes: BandWax[] = [...by.entries()]
      .map(([name, r]) => ({
        name,
        average: round1(r.reduce((a, b) => a + b, 0) / r.length),
        sessions: r.length,
        counts: [0, 1, 2, 3, 4, 5].map((n) => r.filter((x) => x === n).length),
      }))
      .sort((a, b) => b.average - a.average || b.sessions - a.sessions || a.name.localeCompare(b.name));
    const top = waxes[0];
    return top ? { band, name: top.name, average: top.average, sessions: top.sessions, waxes } : { band, name: null, waxes };
  });
}

/**
 * The waxes of one band with a day at this rating, most such days first (the
 * Insights list's filter: tap 5, see which waxes gave a 5 at that temperature).
 */
export function withRating(b: BandBest, rating: number): BandWax[] {
  return b.waxes
    .filter((w) => w.counts[rating] > 0)
    .sort((x, y) => y.counts[rating] - x.counts[rating] || y.average - x.average || x.name.localeCompare(y.name));
}

/** How many sessions used each wax in this zone, rated or not; most used first. */
export function usage(sessions: InsightSession[], zone: Zone, limit = 10): Usage[] {
  const by = new Map<string, number>();
  // Times waxed: a later day on an old wax job was not waxed again.
  for (const s of sessions.filter((x) => !x.carry_day)) {
    for (const name of new Set(s.waxes.filter((w) => w.zone === zone).map((w) => w.name))) {
      by.set(name, (by.get(name) ?? 0) + 1);
    }
  }
  return [...by.entries()]
    .map(([name, n]) => ({ name, sessions: n }))
    .sort((a, b) => b.sessions - a.sessions || a.name.localeCompare(b.name))
    .slice(0, limit);
}

/** The temperature axis: whole degrees, padded, always including 0 when near it. */
export function tempDomain(spread: WaxSpread[]): [number, number] {
  const temps = spread.flatMap((w) => w.points.map((p) => p.temp));
  if (temps.length === 0) return [-20, 5];
  let lo = Math.floor(Math.min(...temps)) - 2;
  let hi = Math.ceil(Math.max(...temps)) + 2;
  if (hi < 2 && hi > -6) hi = 2;
  if (hi - lo < 10) lo = hi - 10;
  return [lo, hi];
}

/** `counts[n]`: how many of the days had a Lasted score of n, 1 to 5. */
export type Lasted = { name: string; average: number; sessions: number; counts: number[] };

/**
 * How long each wax lasted (the workflow review, item 17): its average Lasted
 * score, 1 to 5, over freshly waxed sessions in this zone that have one.
 * Best first, then most sessions.
 */
export function lasted(sessions: InsightSession[], zone: Zone, limit = 8): Lasted[] {
  const by = new Map<string, number[]>();
  for (const s of sessions) {
    if (s.carry_day || s.durability_rating == null) continue;
    for (const name of new Set(s.waxes.filter((w) => w.zone === zone).map((w) => w.name))) {
      by.set(name, [...(by.get(name) ?? []), s.durability_rating]);
    }
  }
  return [...by.entries()]
    .map(([name, r]) => ({
      name,
      average: round1(r.reduce((a, b) => a + b, 0) / r.length),
      sessions: r.length,
      counts: [0, 1, 2, 3, 4, 5].map((n) => r.filter((x) => x === n).length),
    }))
    .sort((a, b) => b.average - a.average || b.sessions - a.sessions || a.name.localeCompare(b.name))
    .slice(0, limit);
}

/** The waxes with a day at this Lasted score, most such days first (the list's filter). */
export function lastedAt(list: Lasted[], score: number): Lasted[] {
  return list
    .filter((l) => l.counts[score] > 0)
    .sort((x, y) => y.counts[score] - x.counts[score] || y.average - x.average || x.name.localeCompare(y.name));
}

export type PaceOnWax = { name: string; average: number; fastest: number; sessions: number };

/**
 * Pace on each wax (the owner's request, 12 December 2026): the average and
 * fastest moving pace, seconds per km, over freshly waxed sessions in this
 * zone that have one. Fastest average first, then most sessions. Pace also
 * depends on the course and the effort, which the page says.
 */
export function paceOnWax(sessions: InsightSession[], zone: Zone, limit = 8, rating: number | null = null): PaceOnWax[] {
  const by = new Map<string, number[]>();
  for (const s of sessions) {
    const pace = s.pace_s_per_km == null ? NaN : Number(s.pace_s_per_km);
    if (s.carry_day || !(pace > 0)) continue;
    // The list's filter: only the days given this rating in this zone.
    if (rating !== null && ratingFor(s, zone) !== rating) continue;
    for (const name of new Set(s.waxes.filter((w) => w.zone === zone).map((w) => w.name))) {
      by.set(name, [...(by.get(name) ?? []), pace]);
    }
  }
  return [...by.entries()]
    .map(([name, p]) => ({ name, average: round1(p.reduce((a, b) => a + b, 0) / p.length), fastest: Math.min(...p), sessions: p.length }))
    .sort((a, b) => a.average - b.average || b.sessions - a.sessions || a.name.localeCompare(b.name))
    .slice(0, limit);
}

export type KickFelt = { name: string; good: number; slipping: number; icing: number };

/**
 * How the kick felt with each grip wax (the workflow review, item 18): the
 * count of good, slipping and icing over freshly waxed classic sessions.
 * Most sessions first.
 */
export function kickFelt(sessions: InsightSession[], limit = 8): KickFelt[] {
  const by = new Map<string, KickFelt>();
  for (const s of sessions) {
    if (s.carry_day || !s.kick_feel || s.technique !== "classic") continue;
    for (const name of new Set(s.waxes.filter((w) => w.zone === "grip").map((w) => w.name))) {
      const k = by.get(name) ?? { name, good: 0, slipping: 0, icing: 0 };
      k[s.kick_feel] += 1;
      by.set(name, k);
    }
  }
  const total = (k: KickFelt) => k.good + k.slipping + k.icing;
  return [...by.values()].sort((a, b) => total(b) - total(a) || a.name.localeCompare(b.name)).slice(0, limit);
}
