// History as a chart, the Skis chart's way (the owner's request): a row per
// rated session, eight columns to start (Date, Venue, Skis, Snow °C, Glide,
// Grip, and Strava and Pace since 12 December 2026), the rest offered under Columns. Pure, so the columns and the cells
// are tested; components/history/history-chart.tsx draws them.

import { columnSet, numCell, signed, textCell, type Cell, type ChartColumn, type ChartRow } from "@/lib/chart/columns";
import { HUMIDITY_LABELS, SNOW_TYPE_LABELS } from "@/lib/catalogue/labels";
import { TECHNIQUE_LABELS } from "@/lib/skis/input";
import { GLIDE_TRACK_LABELS, GRIP_TRACK_LABELS, KICK_FEEL_LABELS, MODE_LABELS, type TrackFeel } from "./vocab";
import type { Sort } from "./filters";
import type { SkierAnswer } from "@/lib/feedback/answers";
import { NO_GRIP, takesGrip } from "@/lib/shop/grip";
import type { ZoneWaxes } from "./waxes-by-zone";
import { paceInput } from "./pace";
import { readStravaLink } from "./strava";

export const HISTORY_COLUMNS: ChartColumn[] = [
  { key: "date", label: "Date", first: true, kind: "date" },
  { key: "venue", label: "Venue", first: true, kind: "text" },
  { key: "ski", label: "Skis", first: true, kind: "text" },
  { key: "snow", label: "Snow °C", first: true, kind: "number" },
  { key: "glide", label: "Glide", first: true, kind: "number" },
  { key: "grip", label: "Grip", first: true, kind: "number" },
  // The owner's request: a tap opens the day's activity in Strava.
  { key: "strava", label: "Strava", first: true, kind: "text" },
  // A starting column since 12 December 2026 (the owner's call); it was under Columns.
  { key: "pace", label: "Pace", first: true, kind: "number" },
  { key: "skier", label: "Skier", first: false, kind: "text" },
  { key: "technique", label: "Technique", first: false, kind: "text" },
  { key: "mode", label: "Race or recreational", first: false, kind: "text" },
  { key: "air", label: "Air °C", first: false, kind: "number" },
  { key: "snowType", label: "Snow type", first: false, kind: "text" },
  { key: "humidity", label: "Snow humidity", first: false, kind: "text" },
  { key: "glideWax", label: "Glide waxes", first: false, kind: "text" },
  { key: "gripWax", label: "Grip waxes", first: false, kind: "text" },
  { key: "kick", label: "Kick", first: false, kind: "text" },
  { key: "lasted", label: "Lasted", first: false, kind: "number" },
  { key: "glideTrack", label: "Glide in or out of track", first: false, kind: "text" },
  { key: "gripTrack", label: "Grip in or out of track", first: false, kind: "text" },
  { key: "day", label: "Later day", first: false, kind: "number" },
  { key: "skierGlide", label: "Skier's glide", first: false, kind: "number" },
  { key: "skierGrip", label: "Skier's grip", first: false, kind: "number" },
  { key: "skierComment", label: "Skier's comment", first: false, kind: "text" },
];

/** One column, Waxes used, held both until 31 December 2026. */
const SPLIT = { waxes: ["glideWax", "gripWax"] };

/** Date stays on the left, where it sticks while the rest scrolls. */
export const HISTORY_SET = columnSet(HISTORY_COLUMNS, ["date"], SPLIT);

/**
 * A shop's: whose skis, with the shop's own two numbers, right after the date (the owner's request,
 * 30 December 2026), and no Strava or Pace, shown or under Columns, as it never fills them in.
 * Nor Kick, which the customer's rating page never asks. Nor the customer's own glide and grip: a shop rates nothing, so Glide and Grip are already theirs. Its
 * choice of columns is saved apart from a skier's ("wax.shopHistoryChart"): one saved before the
 * numbers existed would have hidden them.
 */
const SHOP_LEADS: ChartColumn[] = [
  { key: "skier", label: "Skier", first: true, kind: "text" },
  { key: "customerId", label: "Customer ID", first: true, kind: "text" },
  { key: "transaction", label: "Transaction number", first: true, kind: "text" },
];
/** Whether the customer has rated it, Y or N, beside what they gave (the owner's request, 30 December 2026). */
const RATED: ChartColumn = { key: "rated", label: "Rated", first: true, kind: "text" };
const [DATE, ...REST] = HISTORY_COLUMNS;
export const SHOP_HISTORY_SET = columnSet(
  [DATE, ...SHOP_LEADS, ...REST.filter((c) => !["strava", "pace", "skier", "skierGlide", "skierGrip", "day", "kick"].includes(c.key)).flatMap((c) => (c.key === "glide" ? [RATED, c] : [c]))],
  ["date"],
  SPLIT,
);

export type HistoryRow = {
  id: string;
  occurred_at: string;
  technique: keyof typeof TECHNIQUE_LABELS;
  mode: keyof typeof MODE_LABELS;
  skier_name: string | null;
  ski_name: string | null;
  venue_name: string | null;
  event_name: string | null;
  glide_rating: number | null;
  grip_rating: number | null;
  kick_feel: keyof typeof KICK_FEEL_LABELS | null;
  durability_rating?: number | null;
  glide_track?: TrackFeel | null;
  grip_track?: TrackFeel | null;
  snow_temp_c: number | null;
  air_temp_c: number | null;
  snow_type: keyof typeof SNOW_TYPE_LABELS | null;
  snow_humidity_band: keyof typeof HUMIDITY_LABELS | null;
  /** What went on, by zone (loadZoneWaxes); missing when nothing did. */
  waxes?: ZoneWaxes;
  /** A later day on an earlier wax job, not re-waxed. */
  carry_day: number | null;
  /** The session's Strava activity, when one is linked. */
  strava_url?: string | null;
  /** Moving pace as typed while rating, in seconds per km. */
  pace_s_per_km?: number | null;
  /** A shop's own numbers: the customer's, and the wax job's. */
  customer_id?: string | null;
  transaction_no?: string | null;
  /** A shop only: whether the skis have grip to rate (classic). */
  takes_grip?: boolean;
  /** The skier's own answer from a feedback link (Part 3), when there is one. */
  answer?: SkierAnswer | null;
};

/** A shop's Venue until the customer rates the job: only they know where they skied (the owner's request, 30 December 2026). */
export const WAITING = "Waiting";
const temp = (n: number | null) => numCell(n, n === null ? undefined : signed(n));
/** A shop's number: text, sorted so that 9 comes before 10. */
const idCell = (v: string | null | undefined): Cell => (v ? { text: v, sort: v.toLowerCase().replace(/\d+/g, (d) => d.padStart(15, "0")) } : null);
const rating = (n: number | null) => numCell(n, n ? `${n}/5` : undefined);

function paceCell(s: number | string | null | undefined): Cell {
  const seconds = s === null || s === undefined ? null : Number(s);
  const text = paceInput(seconds, "min_km");
  return text && seconds ? numCell(seconds, `${text} /km`) : null;
}

function stravaCell(url: string | null | undefined): Cell {
  const link = readStravaLink(url ?? "").link;
  return link ? { text: link, sort: 0 } : null;
}

/**
 * One session's cells. `me` is the account holder's name: their own sessions
 * have no skier (skier_id null), so the view's skier_name is empty for them,
 * as in the spreadsheet download.
 */
export function historyRow(r: HistoryRow, me: string): ChartRow {
  return {
    id: r.id,
    cells: {
      // The text is filled in on the device (the reader's own date); the ISO sorts.
      date: { text: r.occurred_at, sort: r.occurred_at },
      venue: textCell(r.event_name ?? r.venue_name ?? r.answer?.place ?? null) ?? (r.takes_grip !== undefined && !r.answer ? { text: WAITING, sort: null } : null),
      ski: textCell(r.ski_name),
      snow: temp(r.snow_temp_c ?? r.answer?.snow ?? null),
      rated: textCell(r.answer ? "Y" : "N"),
      glide: rating(r.glide_rating),
      grip: !r.grip_rating && r.takes_grip === false ? { text: NO_GRIP, sort: null } : rating(r.grip_rating),
      // The link itself, checked again so the chart can only ever link to Strava; sorts linked days first.
      strava: stravaCell(r.strava_url),
      skier: textCell(r.skier_name ?? me),
      customerId: idCell(r.customer_id),
      transaction: idCell(r.transaction_no),
      technique: textCell(TECHNIQUE_LABELS[r.technique]),
      mode: textCell(MODE_LABELS[r.mode]),
      air: temp(r.air_temp_c ?? r.answer?.air ?? null),
      snowType: textCell(r.snow_type ? SNOW_TYPE_LABELS[r.snow_type] : null),
      humidity: textCell(r.snow_humidity_band ? HUMIDITY_LABELS[r.snow_humidity_band] : null),
      glideWax: textCell(r.waxes?.glide || null),
      // The Grip column's rule (lib/shop/grip.ts), for everyone: skate skis have no grip zone.
      gripWax: textCell(r.waxes?.grip || null) ?? (takesGrip(r.technique) ? null : { text: NO_GRIP, sort: null }),
      kick: textCell(r.kick_feel ? KICK_FEEL_LABELS[r.kick_feel] : null),
      lasted: rating(r.durability_rating ?? null),
      // Shown as min/km, sorted on seconds: lowest is fastest.
      pace: paceCell(r.pace_s_per_km),
      glideTrack: textCell(r.glide_track ? GLIDE_TRACK_LABELS[r.glide_track] : null),
      gripTrack: textCell(r.grip_track ? GRIP_TRACK_LABELS[r.grip_track] : null),
      day: numCell(r.carry_day, r.carry_day ? `Day ${r.carry_day}` : undefined),
      skierGlide: rating(r.answer?.glide ?? null),
      skierGrip: rating(r.answer?.grip ?? null),
      skierComment: textCell(r.answer?.comment ?? null),
    },
  };
}

/** The chart's first sort, from the address: Days similar to today asks for best glide first. */
export function initialSort(sort: Sort): { key: string; dir: "asc" | "desc" } {
  if (sort === "glide") return { key: "glide", dir: "desc" };
  if (sort === "grip") return { key: "grip", dir: "desc" };
  if (sort === "snow_temp") return { key: "snow", dir: "asc" };
  return { key: "date", dir: "desc" };
}
