// Matching what was read off a label to the shared wax list. The AI only reads
// the label; this file decides which wax it is, so the shared list stays the
// authority and a misread label can never invent a wax. Every result is shown
// to the skier to confirm before anything is saved.

/** One wax as read off the photo (the shape the AI is asked for, in read.ts). */
export type ReadWax = {
  brand: string | null;
  name: string;
  /** The printed range in °C, colder end first; null when none could be read. */
  low_c: number | null;
  high_c: number | null;
  /** Where it sits in the photo, in plain words ("top row, second from left"). */
  where: string;
  /** How sure the reading is: a label half hidden or blurred is "partly". */
  legible: "clear" | "partly";
};

export type MatchProduct = {
  id: string;
  name: string;
  category: string;
  form: string | null;
  brand: { name: string };
  published_temp_min_c: number | null;
  published_temp_max_c: number | null;
  temp_min_c: number | null;
  temp_max_c: number | null;
  old_published_temp_min_c?: number | null;
  old_published_temp_max_c?: number | null;
  old_temp_min_c?: number | null;
  old_temp_max_c?: number | null;
};

export type Scored<P> = { product: P; score: number };

export type Match<P> = {
  read: ReadWax;
  /** Best first, at most five. Empty when nothing on the list is close. */
  candidates: Scored<P>[];
  /** The top candidate is clearly it: preselected on the confirm screen. */
  confident: boolean;
};

const MAX_CANDIDATES = 5;
const KEEP = 0.35;
const SURE = 0.8;
const CLEAR_LEAD = 0.1;

// Words that say what kind of wax it is rather than which: the list writes "V30 Blue
// Hardwax" where the tin says "V30 Blue", and "GripWax" where the label says "Grip Wax".
// "Klister" is not one of them: Rex Blue and Rex Blue Klister are two waxes.
const GENERIC = new Set(["hardwax", "hard", "wax", "grip", "gripwax", "kick", "kickwax", "glide", "glidewax", "hot", "hotwax", "ski", "skiwax"]);

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/** Words and numbers, accents and punctuation gone: "V40 Blue Extra" -> v40, blue, extra. */
export function words(s: string): string[] {
  return fold(s)
    .replace(/[^a-z0-9.+-]+/g, " ")
    .split(" ")
    .map((w) => w.replace(/^[.+-]+|[.+-]+$/g, ""))
    .filter(Boolean);
}

/** Letters and digits only, so "V 40" and "V-40" and "V40" are one thing. */
export function compact(s: string): string {
  return fold(s).replace(/[^a-z0-9]+/g, "");
}

/** The words that tell one wax from another: the generic ones taken out, unless nothing else is left. */
function telling(s: string): string[] {
  const all = words(s);
  const kept = all.filter((w) => !GENERIC.has(w));
  return kept.length ? kept : all;
}

/** Two words are one when equal, or when one is a model number the other extends ("kx45" and "kx45n"). */
function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  return short.length >= 3 && /\d/.test(short) && long.startsWith(short) && long.length - short.length <= 2;
}

/** How alike two names are, 0 to 1: shared words, or one name held whole in the other. */
export function nameScore(read: string, product: string): number {
  const a = telling(read);
  const b = telling(product);
  if (a.length === 0 || b.length === 0) return 0;
  const shared = a.filter((w) => b.some((x) => sameWord(w, x))).length;
  const dice = (2 * Math.min(shared, b.length)) / (a.length + b.length);
  const ca = a.join("");
  const cb = b.join("");
  // One held whole in the other ("Blue Extra" in "V40 Blue Extra") is close but
  // not certain: the longer name may be a different wax of the same family.
  const contained = ca && cb && (ca === cb ? 1 : ca.includes(cb) || cb.includes(ca) ? 0.85 : 0);
  const score = Math.max(dice, contained || 0);
  // A klister and a hard wax of the same colour share every other word, but are
  // never the same wax: the one word apart counts for more than the rest.
  const klister = (w: string[]) => w.some((x) => x.startsWith("klister"));
  return klister(a) === klister(b) ? score : score * 0.6;
}

/** The brand on the list the label names, if any: read brand first, else the name. */
export function brandOf(read: ReadWax, brands: string[]): string | null {
  const said = compact(read.brand ?? "");
  const inName = compact(read.name);
  let best: string | null = null;
  for (const b of brands) {
    const c = compact(b);
    if (!c) continue;
    const hit = said ? said === c || said.includes(c) || c.includes(said) : inName.startsWith(c);
    // The longest name wins, so "Swix" never beats "Swix Sport" when both exist.
    if (hit && (!best || c.length > compact(best).length)) best = b;
  }
  return best;
}

/**
 * 1 when the range read matches one of the wax's ranges on the list (within half
 * a degree), else 0. A mismatch is never held against a wax: labels often print
 * two ranges (new and old snow), or °F, and the AI may give the other one.
 */
export function rangeAgreement(read: ReadWax, p: MatchProduct): 1 | 0 {
  if (read.low_c === null || read.high_c === null) return 0;
  const [rl, rh] = read.low_c <= read.high_c ? [read.low_c, read.high_c] : [read.high_c, read.low_c];
  const pairs: [number | null | undefined, number | null | undefined][] = [
    [p.published_temp_min_c, p.published_temp_max_c],
    [p.temp_min_c, p.temp_max_c],
    [p.old_published_temp_min_c, p.old_published_temp_max_c],
    [p.old_temp_min_c, p.old_temp_max_c],
  ];
  return pairs.some(([lo, hi]) => lo != null && hi != null && Math.abs(rl - Number(lo)) <= 0.5 && Math.abs(rh - Number(hi)) <= 0.5) ? 1 : 0;
}

/** The name with the brand's words taken off the front, as labels often repeat it. */
function withoutBrand(name: string, brand: string | null): string {
  if (!brand) return name;
  const b = new Set(words(brand));
  const w = words(name);
  let i = 0;
  while (i < w.length && b.has(w[i])) i++;
  return i > 0 && i < w.length ? w.slice(i).join(" ") : name;
}

/**
 * The waxes on the list that this reading could be, best first. Only waxes of
 * the group photographed (glide or grip) are passed in. When the brand is
 * recognised, only that brand's waxes are considered.
 */
export function matchOne<P extends MatchProduct>(read: ReadWax, products: P[]): Match<P> {
  const brands = [...new Set(products.map((p) => p.brand.name))];
  const brand = brandOf(read, brands);
  const pool = brand ? products.filter((p) => p.brand.name === brand) : products;
  const name = withoutBrand(read.name, brand);
  const scored = pool
    .map((product) => {
      const base = nameScore(name, product.name);
      return { product, score: Math.max(0, Math.min(1, base + 0.1 * rangeAgreement(read, product))) };
    })
    .filter((s) => s.score >= KEEP)
    .sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name))
    .slice(0, MAX_CANDIDATES);
  const [first, second] = scored;
  const confident =
    first !== undefined && read.legible === "clear" && first.score >= SURE && (second === undefined || first.score - second.score >= CLEAR_LEAD);
  return { read, candidates: scored, confident };
}

export function matchAll<P extends MatchProduct>(reads: ReadWax[], products: P[]): Match<P>[] {
  return reads.map((r) => matchOne(r, products));
}
