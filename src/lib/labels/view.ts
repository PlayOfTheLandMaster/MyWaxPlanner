// A ski label's page (Ski stickers, CLAUDE.md): what the QR code on a shop's
// label opens. Pure, so the made-up sample and a real page draw the same thing
// and the rules are testable. label_view() decides what is sent; this only words it.

import { HUMIDITY_LABELS, LAYER_ROLE_LABELS, SNOW_TYPE_LABELS } from "@/lib/catalogue/labels";
import type { HumidityBand, LayerRole, SnowType } from "@/lib/catalogue/vocab";
import { temp } from "@/lib/history/share";

export type LabelLayer = { zone: "glide" | "grip"; position: number; layer_role: string | null; wax: string | null };

/** What label_view() returns. */
export type LabelView = {
  /** Asked by the account that made it, signed in. */
  mine: boolean;
  /** The wax job shown, for its own account only. */
  job: string | null;
  wax_private: boolean;
  initials: string;
  /** The pair waxed; null when no pair is named, or it was deleted. */
  ski: { brand: string | null; model: string | null; code: string } | null;
  time_zone: string;
  waxed_at: string | null;
  /** A shop's tech, as "Fred S."; null when none was picked. */
  waxed_by: string | null;
  /** The air temperature a shop waxed for, when it noted one: it knows no day or place. */
  expected_temp_c: number | null;
  /** Stored warm after waxing, at least 24 hours. */
  hot_box: boolean;
  /** The customer's one rating: open, done, or not offered (only a shop's jobs are). */
  rating: "open" | "done" | "off";
  asks_grip: boolean;
  /** Null while the day to ski is not chosen. */
  ski_day: string | null;
  venue: string | null;
  shop: { name: string; website: string | null; logo_path: string | null };
  conditions: {
    air_temp_c: number | null;
    snow_temp_c: number | null;
    snow_temp_estimated: boolean;
    snow_type: string | null;
    snow_humidity_band: string | null;
  } | null;
  /** Null when the shop keeps the wax private. */
  layers: LabelLayer[] | null;
};

export type LabelWaxes = { heading: string; name: string; under: [string, string][] };

/** Plainer than the app's own words for a layer: a stranger reads these. */
const ROLE_WORDS: Record<string, string> = { base: "Base wax", temperature: "Glide wax", kick: "Grip wax", cover: "Grip wax on top" };
const word = (l: LabelLayer) =>
  (l.layer_role && (ROLE_WORDS[l.layer_role] ?? LAYER_ROLE_LABELS[l.layer_role as LayerRole])) || (l.zone === "grip" ? "Grip wax" : "Glide wax");

/**
 * The waxes as the page reads: the finishing glide large, then what is under
 * it, last on first, then any grip. Cleaning and skin care are not waxes, and
 * most shops apply no grip, so grip is there only when there is some (the
 * owner's words). A private wax says only that.
 */
export function labelWaxes(layers: LabelLayer[] | null, initials: string): LabelWaxes {
  if (layers === null) return { heading: "Wax", name: "Private", under: [] };
  const on = layers.filter((l) => l.wax?.trim() && l.layer_role !== "cleaning" && l.layer_role !== "skin_care");
  const down = (zone: LabelLayer["zone"]) => on.filter((l) => l.zone === zone).sort((a, b) => b.position - a.position);
  const [top, ...rest] = [...down("glide"), ...down("grip")];
  if (!top) return { heading: `Waxed for ${initials}`, name: "No wax listed", under: [] };
  return {
    heading: `${top.zone === "glide" ? "Finishing glide" : "Grip wax"} for ${initials}`,
    name: top.wax!,
    under: rest.map((l) => [word(l), l.wax!]),
  };
}

/** The snow lines under the air temperature, leaving out what was not saved. */
export function labelSnow(c: NonNullable<LabelView["conditions"]>): [string, string][] {
  const rows: [string, string | null][] = [
    ["Snow", c.snow_temp_c === null ? null : `${temp(Number(c.snow_temp_c))}${c.snow_temp_estimated ? " (estimated)" : ""}`],
    ["Snow type", c.snow_type && (SNOW_TYPE_LABELS[c.snow_type as SnowType] ?? null)],
    ["Snow humidity", c.snow_humidity_band && (HUMIDITY_LABELS[c.snow_humidity_band as HumidityBand] ?? null)],
  ];
  return rows.filter((r): r is [string, string] => Boolean(r[1]));
}

/** "Saturday 2 January 2027" in the shop's own zone, whatever phone opens it. */
export function labelDay(iso: string, timeZone: string, weekday = true): string {
  const f = (tz: string) =>
    new Intl.DateTimeFormat("en-GB", { ...(weekday ? { weekday: "long" as const } : {}), day: "numeric", month: "long", year: "numeric", timeZone: tz })
      .format(new Date(iso))
      .replace(",", "");
  try {
    return f(timeZone);
  } catch {
    return f("UTC");
  }
}

/** "2026-12-29", the shop's day. */
export function dayInZone(iso: string, timeZone: string): string {
  const f = (tz: string) => new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: tz }).format(new Date(iso));
  try {
    return f(timeZone);
  } catch {
    return f("UTC");
  }
}

/** "29 Dec 2026", for the printed label: three letters of the month, always. */
export function labelShortDay(iso: string, timeZone: string): string {
  return labelDay(iso, timeZone, false).replace(/^(\d+) (\p{L}{3})\p{L}* /u, "$1 $2 ");
}

/** The PDF's name: plain letters only, as a header cannot hold others. */
export function labelFilename(initials: string, waxed: string | null): string {
  const plain = `${initials} ${waxed ?? ""}`.normalize("NFD").replace(/[^A-Za-z0-9 ]/g, "").trim().replace(/\s+/g, "-");
  return `ski-label${plain ? `-${plain}` : ""}.pdf`;
}

/** A code as the database makes it. */
export const isLabelCode = (s: string) => /^[A-Za-z0-9_-]{11}$/.test(s);

/**
 * The address inside the QR code. On the live site always the www address,
 * whatever address the app is open at: a printed label cannot be corrected.
 */
export function labelUrl(origin: string, code: string, live: boolean): string {
  return `${live ? "https://www.mywaxplanner.com" : origin.replace(/\/$/, "")}/s/${code}`;
}

/**
 * The label's code in what a scanner types: the QR code's whole address, or
 * just the end of it. Null for anything else. Never a Customer ID, whether or
 * not the shop may scan.
 */
export function readLabelLink(typed: string): string | null {
  return /^(?:(?:https?:\/\/)?[^\s/]+)?\/s\/([A-Za-z0-9_-]{11})\/?$/i.exec(typed.trim())?.[1] ?? null;
}

/** Initials as a label prints them, "A.S.": up to three letters, or null for none. Typed or from a name. */
export function readInitials(typed: string): string | null {
  const t = typed.trim();
  // "AS", "a.s." and "A S" are letters already; anything with a longer word is a name.
  const words = t.split(/[\s.\-]+/).filter(Boolean);
  const letters = words.length === 1 && words[0].length <= 3 ? [...words[0]] : words.map((w) => [...w][0]);
  const kept = letters.filter((c) => /\p{L}/u.test(c)).slice(0, 3);
  return kept.length ? kept.map((c) => `${c.toLocaleUpperCase("en")}.`).join("") : null;
}

/** A shop's website as typed ("shop.ca" is enough), checked, or why it cannot be used. */
export function readWebsite(typed: unknown): { url: string | null } | { error: string } {
  const t = String(typed ?? "").trim();
  if (!t) return { url: null };
  const no = { error: `“${t.slice(0, 60)}” does not look like a web address. For example www.yourshop.ca.` };
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`);
    if (!["http:", "https:"].includes(u.protocol) || u.username || u.password || !/^[^.]+(\.[^.]+)+$/.test(u.hostname)) return no;
    const url = u.href.replace(/\/$/, "");
    return url.length > 200 ? { error: "That web address is too long. Use the shop's front page." } : { url };
  } catch {
    return no;
  }
}

/** The website as people say it: no https:// in front. */
export const shownWebsite = (url: string) => url.replace(/^https?:\/\//, "");
