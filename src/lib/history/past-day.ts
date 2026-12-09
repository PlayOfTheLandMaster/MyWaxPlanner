// Recording a day skied on waxed skis after the fact (the owner's request,
// 9 December 2026): the skier was not able to record it on the day. They
// pick the date (up to PAST_DAYS back), morning or afternoon, and that day's
// snow; the weather is Open-Meteo's own record for that date, hour and venue,
// looked up when they save, never stored in advance. Pure, so it can be tested.

/** How far back a day may be recorded (the owner's call). */
export const PAST_DAYS = 14;

/** Morning and afternoon, as the owner put them: 10:00 and 14:00, venue-local. */
export const PARTS = { am: "10:00", pm: "14:00" } as const;
export type Part = keyof typeof PARTS;
export const PART_LABELS: Record<Part, string> = { am: "Morning", pm: "Afternoon" };

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** "2026-12-07" moved by `n` days. */
export function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
}

/** The days that may be recorded, yesterday first, given today's date. */
export function pastDays(today: string): string[] {
  return Array.from({ length: PAST_DAYS }, (_, i) => addDays(today, -(i + 1)));
}

/** The day asked for, if it is one that may be recorded; otherwise null (today, the future, too far back, or nonsense). */
export function readPastDay(v: unknown, today: string): string | null {
  if (typeof v !== "string" || !DAY.test(v) || Number.isNaN(Date.parse(`${v}T00:00:00Z`))) return null;
  return pastDays(today).includes(v) ? v : null;
}

export function readPart(v: unknown): Part {
  return v === "pm" ? "pm" : "am";
}

/** "Mon 7 Dec": a day in a list or a heading. */
export function dayLabel(day: string): string {
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
}

/**
 * A local date and time in a time zone, as an exact moment (ISO). Used only
 * when there is no weather for the day to say the venue's clock: the
 * reader's zone stands in for the venue's.
 */
export function localToIso(day: string, time: string, timeZone: string): string {
  const guess = Date.parse(`${day}T${time}:00Z`);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(guess));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  const shown = Date.parse(`${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}:00Z`);
  return new Date(guess - (shown - guess)).toISOString();
}

/**
 * The number a day recorded on `day` takes on its wax job: the first day is
 * 1, so it is 2 plus the later days already skied before it. Days after it
 * are numbered again by the database (renumber_carry_days).
 */
export function dayNumberOn(laterDays: string[], day: string): number {
  return 2 + laterDays.filter((d) => d < day).length;
}
