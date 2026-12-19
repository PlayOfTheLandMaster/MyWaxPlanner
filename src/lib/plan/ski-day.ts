// The day a wax session is for, picked on Today (the owner's idea, 19 December
// 2026): skis are often waxed a day or more before the ski day, so a plan can
// be made on that day's forecast. Optional: Today stays the default. Pure, so
// it is tested.

import { addDays } from "@/lib/history/past-day";

/** How far ahead a plan may be made: the forecast is fetched for today and the next six days (`forecast_days` 7). */
export const AHEAD_DAYS = 6;

/** The hour a later day's plan starts, venue-local: the morning, as a past day's Morning is. */
export const AHEAD_TIME = "10:00";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export type SkiDay = { date: string; label: string; short: string };

/** "Sat 21 Dec", for a day after tomorrow. */
function named(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

/**
 * Today, tomorrow and the days after it that the forecast reaches. `label` is
 * the chip's word ("Today", "Tomorrow", "Sat 21 Dec"); `short` names the day
 * in a button ("tomorrow", "Sat 21 Dec").
 */
export function skiDays(today: string): SkiDay[] {
  return Array.from({ length: AHEAD_DAYS + 1 }, (_, i) => {
    const date = addDays(today, i);
    if (i === 0) return { date, label: "Today", short: "today" };
    if (i === 1) return { date, label: "Tomorrow", short: "tomorrow" };
    return { date, label: named(date), short: named(date) };
  });
}

/** The day asked for, if it is a later day a plan may be made for; otherwise null (today, the past, too far ahead, or nonsense). */
export function readAheadDay(v: unknown, today: string): string | null {
  if (typeof v !== "string" || !DAY.test(v) || Number.isNaN(Date.parse(`${v}T00:00:00Z`))) return null;
  return skiDays(today)
    .slice(1)
    .some((d) => d.date === v)
    ? v
    : null;
}
