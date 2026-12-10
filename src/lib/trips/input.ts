// Trips and races: what a save may contain. Pure, so the form and its tests
// share one set of rules.

export const TRIP_KINDS = ["trip", "race"] as const;
export type TripKind = (typeof TRIP_KINDS)[number];
export const TRIP_KIND_LABELS: Record<TripKind, string> = { trip: "Trip", race: "Race" };

export type TripInput = {
  name: string;
  kind: TripKind;
  starts_on: string;
  ends_on: string | null;
  venue_id: string | null;
  organization_id: string | null;
  notes: string | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const realDay = (v: string) => DAY.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v);

export function readTrip(form: FormData): TripInput | { error: string } {
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  if (!name) return { error: "Give it a name, for example the race or the place." };
  const k = String(form.get("kind") ?? "trip");
  const kind = (TRIP_KINDS as readonly string[]).includes(k) ? (k as TripKind) : "trip";
  const starts_on = String(form.get("starts_on") ?? "").trim();
  if (!realDay(starts_on)) return { error: "Choose the first day." };
  const endRaw = String(form.get("ends_on") ?? "").trim();
  if (endRaw && !realDay(endRaw)) return { error: "The last day is not a date." };
  // One day: no last day, as the date pickers leave it.
  const ends_on = endRaw && endRaw !== starts_on ? endRaw : null;
  if (ends_on && ends_on < starts_on) return { error: "The last day is before the first." };
  const venue = String(form.get("venue_id") ?? "");
  const org = String(form.get("organization_id") ?? "");
  const notes = String(form.get("notes") ?? "").trim().slice(0, 1000) || null;
  return {
    name,
    kind,
    starts_on,
    ends_on,
    venue_id: UUID.test(venue) ? venue : null,
    organization_id: UUID.test(org) ? org : null,
    notes,
  };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const md = (d: string) => `${MONTHS[Number(d.slice(5, 7)) - 1]} ${Number(d.slice(8, 10))}`;

/** "Jan 12, 2027", "Jan 12–14, 2027" or "Jan 30 – Feb 2, 2027", as the app writes dates (en-CA). */
export function tripDates(starts_on: string, ends_on: string | null): string {
  const y = (d: string) => d.slice(0, 4);
  if (!ends_on || ends_on === starts_on) return `${md(starts_on)}, ${y(starts_on)}`;
  if (starts_on.slice(0, 7) === ends_on.slice(0, 7)) return `${md(starts_on)}–${Number(ends_on.slice(8, 10))}, ${y(ends_on)}`;
  if (y(starts_on) === y(ends_on)) return `${md(starts_on)} – ${md(ends_on)}, ${y(ends_on)}`;
  return `${md(starts_on)}, ${y(starts_on)} – ${md(ends_on)}, ${y(ends_on)}`;
}

/** Coming up (or under way) against already over, by the reader's day. */
export function isPast(t: { starts_on: string; ends_on: string | null }, today: string): boolean {
  return (t.ends_on ?? t.starts_on) < today;
}
