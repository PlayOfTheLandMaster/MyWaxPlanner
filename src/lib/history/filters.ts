// The History screen's filters live in the address bar (?technique=skate&venue=a&venue=b),
// so a filtered view can be bookmarked or shared with yourself. Filter is a
// checklist (the owner's request): ticks in one group mean any of them, and
// the groups must all match. This reads them and turns them back into a link.

import { HUMIDITY_BANDS, SNOW_TYPES } from "@/lib/catalogue/vocab";
import { TECHNIQUES } from "@/lib/skis/input";
import { nearRange, readSimilar } from "./similar";
import { KICK_FEELS, MODES } from "./vocab";

export const SORTS = ["date", "glide", "grip", "snow_temp"] as const;
export type Sort = (typeof SORTS)[number];

export type Filters = {
  /** "season" (this season), "30d", "all", or a season such as "2025-26". */
  period: string;
  technique: string[];
  /**
   * "me" (the account holder), "all", or one of the account's skiers. Unset
   * means the skier picked on Today.
   */
  skier?: string;
  ski: string[];
  /** Organizations ticked: sessions of any skier in any of them. */
  org: string[];
  /** Waxed by, as typed on the wax jobs (Quick entry's grid): any of the names ticked. */
  waxer: string[];
  /** A shop's: whether the customer has rated the wax job, "Y" or "N" as its Rated column says. */
  rated: string[];
  venue: string[];
  /** A shop's Venue: the places its chart names, in words. Its customers' are typed, not in Venues. */
  place: string[];
  mode: string[];
  snow: string[];
  snowhum: string[];
  airhum: string[];
  brand: string[];
  product?: string;
  /** The glide ratings ticked (any of them). */
  glide: number[];
  grip: number[];
  kick: string[];
  tmin?: number;
  tmax?: number;
  /** Days similar to today, on: the snow it was ticked for. The range itself is tmin and tmax. */
  near?: number;
  q?: string;
  sort: Sort;
};

/** The groups that are tick lists; each holds any number of values. */
export const LIST_FILTERS = ["technique", "ski", "org", "waxer", "rated", "venue", "place", "mode", "snow", "snowhum", "airhum", "brand", "glide", "grip", "kick"] as const;

type Params = Record<string, string | string[] | undefined>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
const pick = (list: readonly string[], v: string | undefined) => (v && list.includes(v) ? v : undefined);
const uuid = (v: string | undefined) => (v && UUID.test(v) ? v : undefined);
/** Every value given for a name (a ticked group sends one each), kept only when `ok`, without repeats. */
const all = (v: string | string[] | undefined, ok: (x: string) => boolean) =>
  [...new Set((Array.isArray(v) ? v : v === undefined ? [] : [v]).map((x) => x.trim()).filter((x) => x && ok(x)))];
const numberIn = (v: string | undefined, min: number, max: number) => {
  if (v === undefined) return undefined;
  const n = Number(v.replace("−", "-"));
  return Number.isFinite(n) && n >= min && n <= max ? n : undefined;
};

/** August: the season start for an account that has not chosen one. */
export const DEFAULT_SEASON_START = 8;

/** A month 1–12, or the default. */
export function seasonStart(v: unknown): number {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : DEFAULT_SEASON_START;
}

/**
 * A season runs for 12 months from the account's start month (August unless
 * changed on Account) and is named by the year it starts in and the next:
 * with an August start, November 2026 is in "2026-27".
 */
export function seasonOf(date: Date, startMonth = DEFAULT_SEASON_START): string {
  const y = date.getUTCFullYear();
  const start = date.getUTCMonth() + 1 >= startMonth ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

export function seasonRange(season: string, startMonth = DEFAULT_SEASON_START): { from: string; to: string } | null {
  const m = /^(\d{4})-(\d{2})$/.exec(season);
  if (!m) return null;
  const start = Number(m[1]);
  if (String((start + 1) % 100).padStart(2, "0") !== m[2]) return null;
  const mm = String(startMonth).padStart(2, "0");
  return { from: `${start}-${mm}-01T00:00:00Z`, to: `${start + 1}-${mm}-01T00:00:00Z` };
}

/** "2026–27", or "2026" when the season starts in January and stays in one year. */
export function seasonLabel(season: string, startMonth = DEFAULT_SEASON_START): string {
  return startMonth === 1 ? season.slice(0, 4) : season.replace("-", "–");
}

/**
 * The filters in the address. Days similar to today is a tick box that sends one value
 * (`similar`), worked out here. While it is on, the form's own range boxes are empty (fieldsShown),
 * so unticking it leaves nothing behind, and it also sends that it was on (`similar_was`):
 * that is how an untick is told from never ticked, and a range typed since wins.
 */
export function parseFilters(params: Params): Filters {
  const f = readFields(params);
  const similar = readSimilar(first(params.similar));
  const was = numberIn(first(params.similar_was), -40, 0);
  if (was !== undefined && similar) {
    const snowhum = f.snowhum.length ? f.snowhum : similar.snowhum;
    if (f.tmin !== undefined || f.tmax !== undefined) return { ...f, near: undefined, snowhum };
    return { ...f, near: was, ...nearRange(was), snowhum };
  }
  if (was !== undefined) return { ...f, near: undefined, period: f.period === "all" ? "season" : f.period, sort: f.sort === "glide" ? "date" : f.sort };
  // A period picked in the same go stays; This season is only what the form opens with.
  if (similar) return { ...f, ...similar, period: f.period === "season" ? "all" : f.period };
  return f;
}

/** Whether Days similar to today is on, its range not changed since. */
export function similarOn(f: Filters): boolean {
  if (f.near === undefined) return false;
  const range = nearRange(f.near);
  return f.tmin === range.tmin && f.tmax === range.tmax;
}

/** What the form's own snow boxes and humidity ticks hold: nothing that came from Days similar to today. */
export function fieldsShown(f: Filters): Pick<Filters, "tmin" | "tmax" | "snowhum"> {
  return similarOn(f) ? { tmin: undefined, tmax: undefined, snowhum: f.snowhum.length === 1 ? [] : f.snowhum } : f;
}

function readFields(params: Params): Filters {
  const p = (k: string) => first(params[k]);
  const period = p("period");
  const near = numberIn(p("near"), -40, 0);
  return {
    period: period === "30d" || period === "all" || (period && seasonRange(period)) ? period : "season",
    technique: all(params.technique, (x) => TECHNIQUES.includes(x as never)),
    skier: p("skier") === "me" || p("skier") === "all" ? p("skier") : uuid(p("skier")),
    ski: all(params.ski, (x) => UUID.test(x)),
    org: all(params.org, (x) => UUID.test(x)),
    waxer: all(params.waxer, (x) => x.length <= 80),
    rated: all(params.rated, (x) => x === "Y" || x === "N"),
    venue: all(params.venue, (x) => UUID.test(x)),
    place: all(params.place, (x) => x.length <= 120),
    mode: all(params.mode, (x) => MODES.includes(x as never)),
    snow: all(params.snow, (x) => SNOW_TYPES.includes(x as never)),
    snowhum: all(params.snowhum, (x) => HUMIDITY_BANDS.includes(x as never)),
    airhum: all(params.airhum, (x) => HUMIDITY_BANDS.includes(x as never)),
    brand: all(params.brand, (x) => x.length <= 60),
    product: uuid(p("product")),
    glide: all(params.glide, (x) => /^[1-5]$/.test(x)).map(Number),
    grip: all(params.grip, (x) => /^[1-5]$/.test(x)).map(Number),
    kick: all(params.kick, (x) => KICK_FEELS.includes(x as never)),
    tmin: numberIn(p("tmin"), -40, 0),
    tmax: numberIn(p("tmax"), -40, 0),
    near,
    q: p("q")?.slice(0, 80),
    sort: (pick(SORTS, p("sort")) as Sort | undefined) ?? "date",
  };
}

/**
 * The rows the Rated ticks leave; both, or neither, is all of them. Worked out here
 * and not in the query: the answers are other tables', and a list of their ids
 * would outgrow the address.
 */
export function byRated<T extends { id: string }>(rows: T[], rated: string[], answered: { has(id: string): boolean }): T[] {
  return rated.length === 1 ? rows.filter((r) => answered.has(r.id) === (rated[0] === "Y")) : rows;
}

/** Where a wax job was skied and its snow, as History's chart shows them: the job's own, else what the customer said. */
type Shown = { id: string; venue_name: string | null; snow_temp_c: number | null };
type Said = { get(id: string): { place?: string | null; snow?: number | null } | undefined };
const samePlace = (s: string) => s.trim().toLowerCase();

/**
 * A shop's Venue and Snow temperature, filtered on what its chart shows. A shop's job
 * has neither of its own, so asked of the database (historyQuery) they matched nothing.
 */
export function byShown<T extends Shown>(rows: T[], f: Pick<Filters, "place" | "tmin" | "tmax">, answers: Said): T[] {
  const wanted = new Set(f.place.map(samePlace));
  return rows.filter((r) => {
    const said = answers.get(r.id);
    const place = r.venue_name ?? said?.place;
    if (wanted.size && !(place && wanted.has(samePlace(place)))) return false;
    if (f.tmin === undefined && f.tmax === undefined) return true;
    const snow = r.snow_temp_c ?? said?.snow ?? null;
    return snow !== null && snow >= (f.tmin ?? -Infinity) && snow <= (f.tmax ?? Infinity);
  });
}

/** The places to offer a shop, one of each whatever its capitals, A to Z. */
export function placesShown(names: (string | null | undefined)[]): string[] {
  const one = new Map<string, string>();
  for (const n of names) if (n?.trim() && !one.has(samePlace(n))) one.set(samePlace(n), n.trim());
  return [...one.values()].sort((a, b) => a.localeCompare(b));
}

/** The filters as a query string, leaving out defaults. */
export function toQuery(f: Filters, change: Partial<Filters> = {}): string {
  const merged = { ...f, ...change };
  const out = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) {
    if (Array.isArray(v)) {
      for (const x of v) out.append(k, String(x));
      continue;
    }
    if (v === undefined || v === null || v === "") continue;
    if (k === "period" && v === "season") continue;
    if (k === "sort" && v === "date") continue;
    out.set(k, String(v));
  }
  const s = out.toString();
  return s ? `?${s}` : "";
}

/** The date range a period covers, or null for all time. */
export function periodRange(
  period: string,
  now: Date,
  startMonth = DEFAULT_SEASON_START,
): { from?: string; to?: string } | null {
  if (period === "all") return null;
  if (period === "30d") return { from: new Date(now.getTime() - 30 * 86_400_000).toISOString() };
  return seasonRange(period === "season" ? seasonOf(now, startMonth) : period, startMonth);
}

/** How many filters are set, not counting the period, the sort, or whose sessions (picked in the photos above Filter). */
export function activeCount(f: Filters): number {
  return Object.entries(f).filter(
    ([k, v]) => k !== "period" && k !== "sort" && k !== "skier" && k !== "near" && v !== undefined && v !== "" && !(Array.isArray(v) && v.length === 0),
  ).length;
}

/** Recent seasons to offer in the period list, newest first. */
export function recentSeasons(now: Date, count = 5, startMonth = DEFAULT_SEASON_START): string[] {
  const start = Number(seasonOf(now, startMonth).slice(0, 4));
  return Array.from({ length: count }, (_, i) => `${start - i}-${String((start - i + 1) % 100).padStart(2, "0")}`);
}
