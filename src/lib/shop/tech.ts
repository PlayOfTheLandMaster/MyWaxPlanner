// Who is waxing at a shop (the owner's request, 31 December 2026): picked on
// Today, and kept in a cookie, so two benches with an iPad each have their own.
// It lasts for the shop's own day, as Today's wax does: yesterday's tech must not
// be put on today's jobs. Pure, so the rules can be tested.

export type Tech = { id: string; name: string };
export const TECH_COOKIE = "shopTech";

/** What the cookie holds: the day it was picked, the shop and the person. */
export const techValue = (day: string, org: string, id: string) => [day, org, id].join("|");

/** The tech picked today for this shop, by the name they have now; null once the day is over or they have left the staff list. */
export function readTech<T extends Tech>(raw: string | undefined, day: string, org: string, staff: T[]): T | null {
  const [d, o, id] = (raw ?? "").split("|");
  return d === day && o === org ? (staff.find((s) => s.id === id) ?? null) : null;
}
