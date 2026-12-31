// The shop's own numbers and its spreadsheet of wax jobs (ski labels, step 3).
// Pure, so it can be tested; the page and the download route fetch.

import { readLabelLink } from "@/lib/labels/view";
import { dateAndTime, layerText, type ExportDetails } from "@/lib/history/csv";
import { NO_GRIP, gripWaxed } from "@/lib/shop/grip";
import { labelWaxes } from "./view";
import { TECHNIQUE_LABELS } from "@/lib/skis/input";
import { num, type LabelRating } from "./rating";
import type { XlsxCell } from "@/lib/xlsx/write";

export const NUMBER_MAX = 60;

/** A Customer ID or Transaction number as typed or scanned: any text, spaces trimmed, null when empty. */
export function readNumber(typed: unknown, name: string): { value: string | null } | { error: string } {
  const value = String(typed ?? "").trim().replace(/\s+/g, " ");
  // A ski label scanned into the wrong box.
  if (readLabelLink(value)) return { error: `That is the link from a ski label, not a ${name}.` };
  if (value.length > NUMBER_MAX) return { error: `${name} can be up to ${NUMBER_MAX} characters.` };
  return { value: value || null };
}

/** What `ilike` needs to find this text anywhere, with its wildcards taken as plain characters. */
export function containing(find: string): string {
  return `%${find.replace(/[\\%_]/g, "\\$&")}%`;
}

export const contains = (value: string | null, find: string) => Boolean(value?.toLowerCase().includes(find.toLowerCase()));

/** "2026-12-29", and a real day; else null. */
export function readDay(value: string | null | undefined): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value) ? value : null;
}

/** Both days as moments, a day wider each way: whatever the time zone, inRange() then does the exact cut. */
export function wideRange(from: string, to: string): { from: string; to: string } {
  const day = 86_400_000;
  return { from: new Date(Date.parse(`${from}T00:00:00Z`) - day).toISOString(), to: new Date(Date.parse(`${to}T00:00:00Z`) + 2 * day).toISOString() };
}

export type ShopJob = {
  id: string;
  occurred_at: string;
  waxed_at: string | null;
  awaiting_ski: boolean | null;
  technique: "classic" | "skate";
  skier_id: string | null;
  ski_id: string | null;
  transaction_no: string | null;
  waxed_by: string | null;
  glide_rating: number | null;
  grip_rating: number | null;
  notes: string | null;
  expected_temp_c: number | null;
  hot_box: boolean;
  venue_label: string | null;
  /** The customer's one rating, from scanning the label. */
  rating: LabelRating | null;
  ski: { name: string } | null;
  venue: { name: string } | null;
  skier: { name: string; first_name: string | null; last_name: string | null } | null;
  layers: ExportDetails["layers"];
};

/** When it was waxed: a rated job from before waxing was timed has only its day. */
export const waxedOn = (j: Pick<ShopJob, "waxed_at" | "occurred_at">) => j.waxed_at ?? j.occurred_at;

export const inRange = (j: ShopJob, from: string, to: string, timeZone: string) => {
  const [day] = dateAndTime(waxedOn(j), timeZone);
  return day >= from && day <= to;
};

/** The whole name where the shop has it, else the one shown in the app. */
export function fullName(skier: { name: string; first_name?: string | null; last_name?: string | null } | null, me: string): string {
  if (!skier) return me;
  return [skier.first_name, skier.last_name].map((n) => n?.trim()).filter(Boolean).length === 2 ? `${skier.first_name!.trim()} ${skier.last_name!.trim()}` : skier.name;
}

/** The last glide put on, by its name alone: the label's own rule, so the two agree. */
export function finishingGlide(layers: ShopJob["layers"]): string | null {
  const glide = layers
    .filter((l) => l.zone === "glide")
    .map((l) => ({ ...l, wax: l.product ? [l.product.brand?.name, l.product.name].filter(Boolean).join(" ") : l.custom_product }));
  const { name, heading } = labelWaxes(glide, "");
  return heading.startsWith("Finishing glide") ? name : null;
}

export const JOB_HEADERS = [
  "Waxed on",
  "Customer ID",
  "Transaction no.",
  "Skier",
  "Skis",
  "Finishing glide",
  "For",
  "Place",
  "Technique",
  "Glide waxes",
  "Grip waxes",
  "Waxed by",
  "Glide rating",
  "Grip rating",
  "Notes",
  "Expected °C",
  "Hot Box",
  "Skied on",
  "Skied at",
  "Air that day °C",
  "Skier's comment",
] as const;

/** The spreadsheet's rows, oldest first. The shop's numbers are text, so 0042 keeps its zeros. */
export function jobRows(jobs: ShopJob[], customerIds: Map<string, string>, timeZone: string, me: string): XlsxCell[][] {
  const day = (iso: string) => ({ day: dateAndTime(iso, timeZone)[0] });
  return [...jobs]
    .sort((a, b) => Date.parse(waxedOn(a)) - Date.parse(waxedOn(b)))
    .map((j) => [
      day(waxedOn(j)),
      (j.skier_id && customerIds.get(j.skier_id)) || null,
      j.transaction_no,
      fullName(j.skier, me),
      j.ski?.name ?? null,
      finishingGlide(j.layers),
      // Waxed for a day not chosen yet: its date so far is only the waxing's.
      j.awaiting_ski ? null : day(j.occurred_at),
      j.venue?.name ?? j.venue_label,
      TECHNIQUE_LABELS[j.technique] ?? j.technique,
      layerText(j.layers, "glide"),
      layerText(j.layers, "grip"),
      j.waxed_by,
      j.glide_rating,
      j.grip_rating ?? (gripWaxed(j.technique, j.layers) ? null : NO_GRIP),
      j.notes,
      j.expected_temp_c === null ? null : Number(j.expected_temp_c),
      j.hot_box ? "Yes" : null,
      j.rating?.skied_on ? { day: j.rating.skied_on } : null,
      j.rating?.place ?? null,
      num(j.rating?.air_temp_c ?? null),
      j.rating?.comment ?? null,
    ]);
}

/** e.g. "wax-jobs-2026-12-01-to-2026-12-29.xlsx". */
export const jobsFilename = (from: string, to: string) => `wax-jobs-${from}-to-${to}.xlsx`;
