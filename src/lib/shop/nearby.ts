/**
 * Which locations Set Today's Wax lists first (the owner's request, 30
 * December 2026): the shared list holds places abroad, and a shop in Alberta
 * was offered Swiss ones. Distance from home, not the province: a shop near a
 * border has customers skiing on both sides of it.
 */
export const NEARBY_KM = 150;

type Spot = { id: string; latitude: number; longitude: number };

/** Kilometres between two places, as the crow flies. */
export function kmApart(a: Omit<Spot, "id">, b: Omit<Spot, "id">): number {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.latitude - a.latitude) * rad) / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(((b.longitude - a.longitude) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** The ids near home, nearest first, with any of `keep` however far away; null with no home to measure from. */
export function nearbyIds(venues: Spot[], home: string | null, keep: (string | null | undefined)[]): string[] | null {
  const from = venues.find((v) => v.id === home);
  if (!from) return null;
  return venues
    .map((v) => ({ id: v.id, km: kmApart(from, v) }))
    .filter((v) => v.km <= NEARBY_KM || keep.includes(v.id))
    .sort((a, b) => a.km - b.km)
    .map((v) => v.id);
}
