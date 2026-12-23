// The Insights charts that read the air temperature and the forecast (the
// owner's pick of seven, 19 December 2026, after a made-up season showed what
// each could find). Pure, so it is testable; insights-load fills the fields.
// Every chart here leaves out a later day on an old wax job, as Insights'
// other charts do, except the season and the forecast, which are about days.
import { ratingFor, type InsightSession, type Zone } from "./insights";

/** Enough points for a chart to be worth drawing. */
export const ENOUGH_POINTS = 3;

const fresh = (s: InsightSession) => !s.carry_day;
const round1 = (n: number) => Math.round(n * 10) / 10;
const mean = (xs: number[]) => round1(xs.reduce((a, b) => a + b, 0) / xs.length);

/** The two places skied most, in that order; any other place is "other". */
export function topVenues(sessions: InsightSession[]): string[] {
  const n = new Map<string, number>();
  for (const s of sessions) if (s.venue_name) n.set(s.venue_name, (n.get(s.venue_name) ?? 0) + 1);
  return [...n]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 2)
    .map(([v]) => v);
}

export type DayPoint = { session: string; date: string; air: number; venue: string | null };

/** One point per day skied: the air temperature measured on the day. */
export function seasonDays(sessions: InsightSession[]): DayPoint[] {
  return sessions
    .filter((s) => s.occurred_at && s.air_temp_c != null)
    .map((s) => ({ session: s.id, date: s.occurred_at!.slice(0, 10), air: s.air_temp_c!, venue: s.venue_name ?? null }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * The days split into seasons: a gap of more than 60 days starts a new one, so
 * a summer is cut out of the time line rather than drawn as empty space.
 */
export function seasons(days: DayPoint[]): DayPoint[][] {
  const out: DayPoint[][] = [];
  for (const d of days) {
    const last = out.at(-1)?.at(-1);
    if (!last || (Date.parse(d.date) - Date.parse(last.date)) / 86_400_000 > 60) out.push([d]);
    else out.at(-1)!.push(d);
  }
  return out;
}

export type BandAverage = { from: number; average: number; days: number };

/** Averages in bands of `width` degrees, keyed by each band's colder end. */
export function bandAverages(points: { x: number; y: number }[], width = 3): BandAverage[] {
  const by = new Map<number, number[]>();
  for (const p of points) {
    const from = Math.floor(p.x / width) * width;
    by.set(from, [...(by.get(from) ?? []), p.y]);
  }
  return [...by].sort((a, b) => a[0] - b[0]).map(([from, ys]) => ({ from, average: mean(ys), days: ys.length }));
}

export type PairPoints = { ski: string; points: { session: string; air: number; rating: number }[]; bands: BandAverage[] };

/** Glide rating against the air, for each skate pair with enough days (most days first, at most three). */
export function skatePairs(sessions: InsightSession[]): PairPoints[] {
  const by = new Map<string, PairPoints["points"]>();
  for (const s of sessions) {
    if (!fresh(s) || s.technique !== "skate" || !s.ski_name || s.air_temp_c == null || s.glide_rating == null) continue;
    by.set(s.ski_name, [...(by.get(s.ski_name) ?? []), { session: s.id, air: s.air_temp_c, rating: s.glide_rating }]);
  }
  return [...by]
    .filter(([, p]) => p.length >= ENOUGH_POINTS)
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([ski, points]) => ({ ski, points, bands: bandAverages(points.map((p) => ({ x: p.air, y: p.rating }))) }));
}

export type WaxRange = {
  name: string;
  range: [number, number] | null;
  points: { session: string; air: number; rating: number }[];
  outside: number;
};

/**
 * Each wax's printed air range beside the days it was used, by the air on
 * the day and the rating. `outside` counts days beyond the printed range.
 * Most days first, as the owner's prototype drew them.
 */
export function waxRanges(sessions: InsightSession[], zone: Zone, limit = 12): WaxRange[] {
  const by = new Map<string, WaxRange>();
  for (const s of sessions) {
    const r = ratingFor(s, zone);
    if (!fresh(s) || r == null || s.air_temp_c == null) continue;
    for (const w of s.waxes) {
      if (w.zone !== zone) continue;
      const e = by.get(w.name) ?? { name: w.name, range: w.range ?? null, points: [], outside: 0 };
      if (!e.points.some((p) => p.session === s.id)) e.points.push({ session: s.id, air: s.air_temp_c, rating: r });
      by.set(w.name, e);
    }
  }
  const list = [...by.values()];
  for (const w of list) w.outside = w.range ? w.points.filter((p) => p.air < w.range![0] || p.air > w.range![1]).length : 0;
  return list
    .sort((a, b) => b.points.length - a.points.length || a.name.localeCompare(b.name))
    .slice(0, limit);
}

/**
 * The Bézier handles (a third and two thirds along) of a smooth curve through
 * the points, one pair per stretch. A monotone cubic: it goes through every
 * value and never swings past the two it joins.
 */
export function smoothCurve(ts: number[], ys: number[]): { ca: number; cb: number }[] {
  const n = ts.length;
  const grad = ts.slice(1).map((t, i) => (ys[i + 1] - ys[i]) / (t - ts[i]));
  const slope = ts.map((t, i) => {
    if (n < 2) return 0;
    if (i === 0) return grad[0];
    if (i === n - 1) return grad[n - 2];
    const [p, q] = [grad[i - 1], grad[i]];
    if (p * q <= 0) return 0;
    const [h, k] = [t - ts[i - 1], ts[i + 1] - t];
    return Math.sign(p) * Math.min(Math.abs(p * k + q * h) / (h + k), 3 * Math.abs(p), 3 * Math.abs(q));
  });
  return ts.slice(1).map((t, i) => {
    const h = t - ts[i];
    return { ca: ys[i] + (slope[i] * h) / 3, cb: ys[i + 1] - (slope[i + 1] * h) / 3 };
  });
}

/** One whole degree on a wax's line; `days` is 0 where nothing was rated and the line fills it in. */
export type LinePoint = { t: number; y: number; days: number };
/** One stretch of the curve between two rated degrees, as a Bézier; `gap` when degrees between them had no rating. */
export type LineRun = { a: number; b: number; ya: number; yb: number; ca: number; cb: number; gap: boolean };

/**
 * A wax's ratings as one smooth line, a value for each whole degree (the
 * owner's design, 23 December 2026). Days count at their own degree in full,
 * half as much one degree away and a quarter two away, so one odd day makes
 * no spike; the owner asked for less smoothing than the first try (3, 2, 1).
 * The curve (smoothCurve) never swings past the values it joins.
 */
export function ratingLine(points: { air: number; rating: number }[]): { points: LinePoint[]; runs: LineRun[] } {
  const by = new Map<number, number[]>();
  for (const p of points) {
    const t = Math.round(p.air) || 0; // no −0
    by.set(t, [...(by.get(t) ?? []), p.rating]);
  }
  const ts = [...by.keys()].sort((a, b) => a - b);
  const ys = ts.map((t) => {
    let sum = 0;
    let weight = 0;
    for (const u of ts) {
      const away = Math.abs(u - t);
      if (away > 2) continue;
      for (const r of by.get(u)!) {
        sum += r / 2 ** away;
        weight += 1 / 2 ** away;
      }
    }
    return sum / weight;
  });
  const curve = smoothCurve(ts, ys);
  const out: LinePoint[] = [];
  const runs: LineRun[] = [];
  ts.forEach((t, i) => {
    if (i > 0) {
      const a = ts[i - 1];
      const h = t - a;
      const run = { a, b: t, ya: ys[i - 1], yb: ys[i], ...curve[i - 1], gap: h > 1 };
      runs.push(run);
      for (let u = a + 1; u < t; u++) {
        const q = (u - a) / h;
        const p = 1 - q;
        out.push({ t: u, y: p ** 3 * run.ya + 3 * p * p * q * run.ca + 3 * p * q * q * run.cb + q ** 3 * run.yb, days: 0 });
      }
    }
    out.push({ t, y: ys[i], days: by.get(t)!.length });
  });
  return { points: out, runs };
}

export type KickMiss = { session: string; wax: string; offset: number; feel: "good" | "slipping" | "icing" };

/** Degrees from a range: 0 inside it, negative colder than it, positive warmer. */
export function offFrom(air: number, [lo, hi]: [number, number]): number {
  return air < lo ? round1(air - lo) : air > hi ? round1(air - hi) : 0;
}

/** Each waxed classic day with a kick feel: how far the air was from the kick wax's printed range. */
export function kickMisses(sessions: InsightSession[]): KickMiss[] {
  const out: KickMiss[] = [];
  for (const s of sessions) {
    if (!fresh(s) || s.technique !== "classic" || !s.kick_feel || s.air_temp_c == null) continue;
    const w = s.waxes.find((x) => x.zone === "grip" && x.range);
    if (w?.range) out.push({ session: s.id, wax: w.name, offset: offFrom(s.air_temp_c, w.range), feel: s.kick_feel });
  }
  return out;
}

export const GRIP_BANDS = [
  { key: "cold", label: "Below −8 °C", test: (t: number) => t < -8 },
  { key: "mid", label: "−8 to −2 °C", test: (t: number) => t >= -8 && t <= -2 },
  { key: "warm", label: "Above −2 °C", test: (t: number) => t > -2 },
] as const;

export type SkinOrWax = {
  key: string;
  label: string;
  waxable: { average: number; days: number } | null;
  skin: { average: number; days: number } | null;
};

/** The average grip rating on waxable and skin classic pairs, by the air temperature. */
export function skinOrWax(sessions: InsightSession[]): SkinOrWax[] | null {
  const pick = (cat: "waxable" | "skin", test: (t: number) => boolean) => {
    const rs = sessions
      .filter(
        (s) =>
          fresh(s) &&
          s.technique === "classic" &&
          s.ski_category === cat &&
          s.grip_rating != null &&
          s.air_temp_c != null &&
          test(s.air_temp_c),
      )
      .map((s) => s.grip_rating!);
    return rs.length ? { average: mean(rs), days: rs.length } : null;
  };
  const rows = GRIP_BANDS.map((b) => ({ key: b.key, label: b.label, waxable: pick("waxable", b.test), skin: pick("skin", b.test) }));
  const days = (c: "waxable" | "skin") => rows.reduce((n, r) => n + (r[c]?.days ?? 0), 0);
  // Only worth drawing when both kinds have been skied.
  return days("waxable") >= ENOUGH_POINTS && days("skin") >= ENOUGH_POINTS ? rows : null;
}

export type ForecastPoint = { session: string; forecast: number; actual: number; venue: string | null };
export type ForecastCheck = { points: ForecastPoint[]; within2: number; farOff: number; farOffGlide: number | null; glide: number | null };

/** The forecast air temperature (when the wax was chosen) against the one measured on the day. */
export function forecastCheck(sessions: InsightSession[]): ForecastCheck {
  const days = sessions.filter((s) => s.forecast_air_c != null && s.air_temp_c != null);
  const points = days.map((s) => ({ session: s.id, forecast: s.forecast_air_c!, actual: s.air_temp_c!, venue: s.venue_name ?? null }));
  const far = days.filter((s) => Math.abs(s.forecast_air_c! - s.air_temp_c!) > 3 && fresh(s) && s.glide_rating != null);
  const rated = days.filter((s) => fresh(s) && s.glide_rating != null);
  return {
    points,
    within2: points.filter((p) => Math.abs(p.forecast - p.actual) <= 2).length,
    farOff: far.length,
    farOffGlide: far.length ? mean(far.map((s) => s.glide_rating!)) : null,
    glide: rated.length ? mean(rated.map((s) => s.glide_rating!)) : null,
  };
}

/** `off` is whole degrees: 0 for about right. `way` is null when it misses on both sides. */
export type ForecastPlace = { venue: string; days: number; off: number; way: "colder" | "warmer" | null };
export type ForecastPlaces = { places: ForecastPlace[]; other: { days: number } | null };

/**
 * How the day turned out against the forecast at each place, furthest off
 * first. A place with fewer than three days goes into `other`: too few to say.
 * Misses that go both ways are never averaged away to "about right".
 */
export function forecastPlaces(points: ForecastPoint[]): ForecastPlaces {
  const by = new Map<string, number[]>();
  for (const p of points) if (p.venue) by.set(p.venue, [...(by.get(p.venue) ?? []), p.actual - p.forecast]);
  const kept = [...by].filter(([, d]) => d.length >= ENOUGH_POINTS);
  const places = kept.map(([venue, d]): ForecastPlace => {
    const lean = d.reduce((a, b) => a + b, 0) / d.length;
    const miss = d.reduce((a, b) => a + Math.abs(b), 0) / d.length;
    if (miss <= 1) return { venue, days: d.length, off: 0, way: null };
    // It leans one way when most of the miss is on that side.
    if (Math.abs(lean) >= 1 && Math.abs(lean) >= miss / 2)
      return { venue, days: d.length, off: Math.round(Math.abs(lean)), way: lean < 0 ? "colder" : "warmer" };
    return { venue, days: d.length, off: Math.round(miss), way: null };
  });
  places.sort((a, b) => b.off - a.off || b.days - a.days || a.venue.localeCompare(b.venue));
  const rest = points.length - places.reduce((n, p) => n + p.days, 0);
  return { places, other: rest > 0 ? { days: rest } : null };
}
