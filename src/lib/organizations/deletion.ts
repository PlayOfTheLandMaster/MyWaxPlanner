// What deleting an organization takes and what it leaves, in plain words, for
// the screen that asks. The database does the work: memberships and staff
// cascade, a trip only loses its link (20261299000000).

export type OrganizationHolds = { skiers: number; staff: number; trips: number; labels?: number; contact: boolean; notes: boolean; logo: boolean };

const n = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

export function deletionSummary(h: OrganizationHolds): { lost: string[]; kept: string[] } {
  const lost = [["The organization and its name", h.contact && "contact details", h.notes && "notes", h.logo && "logo"].filter(Boolean).join(", ")];
  if (h.skiers > 0) lost.push(`Who was in it: the role and group of ${n(h.skiers, "skier", "skiers")}`);
  if (h.staff > 0) lost.push(`Its staff list: ${n(h.staff, "person", "people")}`);
  if (h.labels) lost.push(`${n(h.labels, "ski label", "ski labels")}: scanning one will say it is not in use`);
  const kept = [
    h.skiers > 0
      ? `${h.skiers === 1 ? "The skier" : `The ${h.skiers} skiers`}, with their skis, wax jobs and ratings`
      : "Every skier, pair of skis, wax job and rating on your account",
  ];
  if (h.trips > 0) kept.push(`${n(h.trips, "trip or race", "trips and races")}, no longer linked to an organization`);
  kept.push("Anyone's own My Wax Planner account: this changes only yours");
  return { lost, kept };
}
