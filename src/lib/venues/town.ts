// A town's position from its name, for a customer rating a wax at a place not on
// our ski area list. Open-Meteo's own place names, so no map search: that allows
// one request a second, and the page is open to anyone. The pick is pure and tested.

import { CA, US } from "./place";

export type TownHit = {
  name: string;
  latitude: number;
  longitude: number;
  elevation?: number;
  feature_code?: string;
  population?: number;
  country_code?: string;
  country?: string;
  admin1?: string;
};
export type Town = { name: string; latitude: number; longitude: number; elevation_m: number | null };

const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** "Lake Placid, NY" → "Lake Placid". */
const townOf = (text: string) => text.split(",")[0].trim();

/** Every country's English name, from the platform's own list. */
const countries = () => {
  const names = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });
  const az = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
  return az.flatMap((a) => az.map((b) => names.of(a + b) ?? ""));
};
let regions: Set<string> | null = null;
/** A province, state or country by itself, which is not a town: "Yukon", "Norway". */
const isRegion = (name: string) => (regions ??= new Set([...Object.values(CA), ...Object.values(US), ...countries()].filter(Boolean).map(plain))).has(plain(name));

/**
 * The town meant: named exactly so. The service itself keeps to a province or
 * country typed after a comma, short or in full. With several, one in Canada
 * first, as the shops are, then the largest. The page names what was found, so
 * a wrong one is seen and changed. A region's name means only a town in that region (Québec, New York): "Yukon"
 * found Yukon, Oklahoma, and would have rated a Whitehorse day at its temperature.
 */
export function pickTown(hits: TownHit[], text: string): Town | null {
  const region = !text.includes(",") && isRegion(text);
  const found = hits
    .filter((h) => /^(PPL|RSRT)/.test(h.feature_code ?? "") && plain(h.name) === plain(townOf(text)))
    .filter((h) => !region || [h.admin1, h.country].some((r) => r && plain(r) === plain(text)))
    .sort((a, b) => Number(b.country_code === "CA") - Number(a.country_code === "CA") || (b.population ?? 0) - (a.population ?? 0))[0];
  if (!found) return null;
  return {
    name: [found.name, found.admin1, found.country_code === "CA" ? null : found.country].filter(Boolean).join(", "),
    latitude: found.latitude,
    longitude: found.longitude,
    elevation_m: found.elevation ?? null,
  };
}

/** The town typed, or null when there is none or the service does not answer. */
export async function findTown(text: string): Promise<Town | null> {
  if (townOf(text).length < 3) return null;
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.search = new URLSearchParams({ name: text, count: "50", language: "en", format: "json" }).toString();
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000), cache: "force-cache", next: { revalidate: 86_400 } });
    if (!res.ok) return null;
    return pickTown(((await res.json()) as { results?: TownHit[] }).results ?? [], text);
  } catch {
    return null;
  }
}
