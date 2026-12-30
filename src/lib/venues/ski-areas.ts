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
  "ski skiing nordic nordique xc cross country club centre center trail trails sentier sentiers de du des la le les l d fond the of at area resort provincial national society societe association canada".split(" "),
);
const PROVINCES = Object.entries(CA).map(([code, name]) => [plain(name), code] as const);

/** A club's web address read as its name: "https://www.fernienordic.com/trails" → "fernienordic". */
export function fromAddress(text: string): string {
  const m = /^(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+)(?:\.[a-z0-9-]+)*\.(?:com|ca|org|net|club|ski|info)(?:\/\S*)?$/i.exec(text.trim());
  return m ? m[1].replace(/-/g, " ") : text;
}

/** "BC", "B.C." or "bc" at the end, or in capitals anywhere: "on" and "pe" inside a name are only words. */
function takeCode(text: string): { rest: string; code: string | null } {
  const t = text
    .replace(/\b([a-z])\.\s?([a-z])\.?(?![a-z])/gi, "$1$2")
    .replace(/\bP\.?E\.?I\b\.?/gi, "PE")
    .replace(/[\s,]*\bcanada\s*$/i, "");
  for (const re of [/\b([a-z]{2})\W*$/i, /\b([A-Z]{2})\b/]) {
    const m = re.exec(t);
    const code = m?.[1].toUpperCase();
    if (m && code && CA[code]) return { rest: `${t.slice(0, m.index)} ${t.slice(m.index + 2)}`, code };
  }
  return { rest: text, code: null };
}

/** The words that tell one place from another, without the province ("Canmore, Alberta" or "Canmore, AB" → canmore). */
function words(text: string): { find: string[]; province: string | null } {
  const { rest, code } = takeCode(text);
  let t = ` ${plain(rest)} `;
  let province: string | null = code;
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

/** A province or territory and nothing more: which place in it is still to be said. */
export const isProvince = (text: string) => PROVINCES.some(([name]) => name === plain(text));

/** Every listed area in the province or territory typed by itself: "Yukon", "yuk", "YT" or "Québec". */
export function areasInProvince(text: string, list = SKI_AREAS_CANADA): SkiArea[] {
  const t = plain(text);
  const codes = PROVINCES.filter(([name, code]) => t === code.toLowerCase() || (t.length >= 3 && name.startsWith(t))).map(([, code]) => code);
  return list.filter((a) => codes.includes(a.province)).sort((a, b) => a.name.localeCompare(b.name));
}

type Area = { country?: string | null; province?: string | null; anyProvince?: boolean };

/**
 * When nothing is listed in the province asked for, picked or typed, the same
 * search in the others: the owner looked for Fernie in Alberta, a slip the
 * screen answered with an empty list. Null when no Canadian province was asked for.
 */
export function findElsewhere(texts: string[], area: Area = {}): { asked: string; found: string; areas: SkiArea[] } | null {
  const typed = texts.map((t) => words(t).province).find(Boolean);
  const asked = area.province ? Object.values(CA).find((n) => inProvince(n, area.province!)) : typed ? CA[typed] : null;
  if (!asked || findSkiAreas(texts, area).length) return null;
  const areas = findSkiAreas(texts, { ...area, anyProvince: true });
  if (!areas.length) return null;
  const names = [...new Set(areas.map((a) => CA[a.province]))];
  return { asked, found: names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0], areas };
}

/**
 * The listed areas a search means, best first: by name, then by another name,
 * then by the town. Nothing for a search that is only "ski club".
 */
export function findSkiAreas(texts: string[], area: Area = {}, list = SKI_AREAS_CANADA): SkiArea[] {
  if (area.country && area.country !== "ca") return [];
  const found = new Map<SkiArea, number>();
  for (const text of texts) {
    const { find, province } = words(text);
    if (!find.length) continue;
    for (const a of list) {
      if (province && !area.anyProvince && a.province !== province) continue;
      if (area.province && !area.anyProvince && !inProvince(CA[a.province], area.province)) continue;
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
