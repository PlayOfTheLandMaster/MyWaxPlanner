// Add a venue looks in our own list of Canadian cross-country ski areas first
// (the owner's request, 29 December 2026), then on the whole map if asked.
// Pure, so it is tested; the list itself is ski-areas-canada.ts.

import { CA } from "./place";
import { inProvince } from "./search-area";
import { SKI_AREAS_CANADA } from "./ski-areas-canada";

export type SkiArea = {
  name: string;
  /** Two letters, as in CA. */
  province: string;
  town: string;
  latitude: number;
  longitude: number;
  /** Other names people search by: an old name, the club, the park it is in. */
  also?: string[];
};

const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// Words that say what kind of place it is, not which one: "Lappe Nordic Ski
// Club" must find Lappe Nordic Centre.
const KIND = new Set(
  "ski skiing nordic nordique xc cross country club centre center trail trails sentier sentiers de du des la le les l d fond the of at area resort provincial national".split(" "),
);
const PROVINCES = Object.entries(CA).map(([code, name]) => [plain(name), code] as const);

/** The words that tell one place from another, without the province ("Canmore, Alberta" → canmore). */
function words(text: string): { find: string[]; province: string | null } {
  let t = ` ${plain(text)} `;
  let province: string | null = null;
  for (const [name, code] of PROVINCES) {
    // "Québec" is a city too, so a name typed alone is left to be found as one.
    if (t.trim() !== name && t.includes(` ${name} `)) {
      t = t.replace(` ${name} `, " ");
      province = code;
    }
  }
  return { find: t.split(" ").filter((w) => w && !KIND.has(w)), province };
}

/** Every word typed starts a word of the place's: "sover lake" finds Sovereign Lake. */
const allIn = (find: string[], text: string) => {
  const have = plain(text).split(" ");
  return find.every((w) => have.some((h) => (w.length < 3 ? h === w : h.startsWith(w))));
};

/**
 * The listed areas a search means, best first: by name, then by another name,
 * then by the town. Nothing for a search that is only "ski club".
 */
export function findSkiAreas(texts: string[], area: { country?: string | null; province?: string | null } = {}, list = SKI_AREAS_CANADA): SkiArea[] {
  if (area.country && area.country !== "ca") return [];
  const found = new Map<SkiArea, number>();
  for (const text of texts) {
    const { find, province } = words(text);
    if (!find.length) continue;
    for (const a of list) {
      if (province && a.province !== province) continue;
      if (area.province && !inProvince(CA[a.province], area.province)) continue;
      const also = a.also ?? [];
      const rank = [a.name, ...also].some((n) => plain(n) === plain(text))
        ? 0
        : allIn(find, a.name)
          ? 1
          : also.some((n) => allIn(find, n))
            ? 2
            : allIn(find, `${a.name} ${a.town} ${also.join(" ")}`)
              ? 3
              : null;
      if (rank !== null) found.set(a, Math.min(rank, found.get(a) ?? 9));
    }
  }
  return [...found].sort((x, y) => x[1] - y[1] || x[0].name.localeCompare(y[0].name)).map(([a]) => a).slice(0, 12);
}

/** "Chelsea, QC", as a venue's Area is written. */
export const areaOf = (a: SkiArea) => `${a.town}, ${a.province}`;
