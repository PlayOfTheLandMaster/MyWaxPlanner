// Comparing sessions side by side: the rows of the table and which of them
// differ. Pure, so it is testable; the page loads the sessions.

import { HUMIDITY_LABELS, LAYER_ROLE_LABELS, SNOW_TYPE_LABELS } from "@/lib/catalogue/labels";
import type { HumidityBand, LayerRole, SnowType } from "@/lib/catalogue/vocab";
import { TECHNIQUE_LABELS } from "@/lib/skis/input";
import type { Session } from "./load";
import { NO_GRIP, gripWaxed } from "@/lib/shop/grip";
import { temp } from "./share";
import { formatPace } from "./pace";
import { readStravaLink } from "./strava";
import { KICK_FEEL_LABELS, MODE_LABELS, SKY_LABELS, TRACK_LABELS, ZONE_ROLES, type Sky, type Track } from "./vocab";

export type CompareRow = {
  label: string;
  /** One value per session, in column order; null shows as a dash. */
  values: (string | null)[];
  /** The sessions disagree here, so it is worth a look. */
  differs: boolean;
  /** "link": each value is a checked Strava address, drawn as a link rather than as text. */
  kind?: "link";
  /** Shown even when every value is empty (Pace, the owner's call), so the skier sees it is asked. */
  always?: boolean;
};

export type CompareSection = { title: string; rows: CompareRow[] };

export const MAX_COMPARE = 4;

/** The session ids from the address: valid uuids, no repeats, at most four. */
export function parseCompareIds(raw: string | string[] | undefined): { ids: string[]; tooMany: boolean } {
  const list = (Array.isArray(raw) ? raw : raw ? [raw] : []).flatMap((v) => v.split(","));
  const ids = [...new Set(list.map((v) => v.trim()).filter((v) => /^[0-9a-f-]{36}$/i.test(v)))];
  return { ids: ids.slice(0, MAX_COMPARE), tooMany: ids.length > MAX_COMPARE };
}

function row(label: string, values: (string | null)[]): CompareRow {
  const filled = values.map((v) => (v === null || v === "" ? null : v));
  return { label, values: filled, differs: new Set(filled).size > 1 };
}

function waxName(l: Session["layers"][number]): string | null {
  if (l.product) return [l.product.brand?.name, l.product.name].filter(Boolean).join(" ");
  return l.custom_product;
}

/** One row per layer role used by any of the sessions, in prep order. */
function layerRows(sessions: Session[], zone: "glide" | "grip"): CompareRow[] {
  const used = new Set(sessions.flatMap((s) => s.layers.filter((l) => l.zone === zone).map((l) => l.layer_role ?? "")));
  const roles = [...ZONE_ROLES[zone].filter((r) => used.has(r)), ...(used.has("") ? [""] : [])];
  return roles.map((role) =>
    row(
      role ? (LAYER_ROLE_LABELS[role as LayerRole] ?? role) : "Other layer",
      sessions.map((s) => {
        const names = s.layers
          .filter((l) => l.zone === zone && (l.layer_role ?? "") === role)
          .sort((a, b) => a.position - b.position)
          .map(waxName)
          .filter(Boolean);
        return names.length ? names.join(" + ") : null;
      }),
    ),
  );
}

/** Every grip wax a session used, in prep order (by role, then position), or null. */
function gripWaxes(s: Session): string | null {
  const order = ZONE_ROLES.grip;
  const rank = (role: string | null) => {
    const i = order.indexOf(role ?? "");
    return i === -1 ? order.length : i;
  };
  const names = s.layers
    .filter((l) => l.zone === "grip")
    .sort((a, b) => rank(a.layer_role) - rank(b.layer_role) || a.position - b.position)
    .map(waxName)
    .filter(Boolean);
  return names.length ? names.join(" + ") : null;
}

const rating = (n: number | null) => (n ? `${n}/5` : null);

/** `customerIds`: a shop's number for each session's customer, in column order; only a shop has the row, and says NA for grip it did not wax. */
export function compareSections(sessions: Session[], me = "Me", customerIds?: (string | null)[]): CompareSection[] {
  const cond = (s: Session) => s.actual ?? s.forecast;
  const forecastOnly = (s: Session) => !s.actual && Boolean(s.forecast);
  const anyClassic = sessions.some((s) => s.technique === "classic");

  const sections: CompareSection[] = [
    {
      // First, the owner's call (12 December 2026): how it went is what a comparison is for;
      // the column headings already name each session's place and date.
      title: "How it went",
      rows: [
        row("Glide", sessions.map((s) => rating(s.glide_rating))),
        ...(anyClassic
          ? [
              row("Grip", sessions.map((s) => rating(s.grip_rating) ?? (customerIds && !gripWaxed(s.technique, s.layers) ? NO_GRIP : null))),
              row("Kick", sessions.map((s) => (s.kick_feel ? KICK_FEEL_LABELS[s.kick_feel] : null))),
            ]
          : []),
        row("Lasted", sessions.map((s) => rating(s.durability_rating))),
        // Strava's own moving pace, typed in while rating; never worked out from km and hours.
        // Always shown, dashes until paces are entered (the owner's call, 12 December 2026).
        { ...row("Pace", sessions.map((s) => formatPace(s.pace_s_per_km))), always: true },
        // No Notes row: free text side by side did not compare (the owner's call); each session's page has them.
      ],
    },
    {
      // Second, the owner's call (12 December 2026): the glide layers, then one Grip wax row
      // with every grip wax used, in prep order (classic only).
      title: "Wax",
      rows: [
        ...layerRows(sessions, "glide"),
        ...(anyClassic ? [row("Grip wax", sessions.map((s) => gripWaxes(s)))] : []),
      ],
    },
    {
      title: "Conditions",
      rows: [
        row("Snow", sessions.map((s) => {
          const c = cond(s);
          if (c?.snow_temp_c == null) return null;
          return `${temp(Number(c.snow_temp_c))}${c.snow_temp_estimated ? " (est.)" : ""}${forecastOnly(s) ? " (forecast)" : ""}`;
        })),
        row("Air", sessions.map((s) => {
          const c = cond(s);
          return c?.air_temp_c == null ? null : `${temp(Number(c.air_temp_c))}${forecastOnly(s) ? " (forecast)" : ""}`;
        })),
        row("Snow type", sessions.map((s) => {
          const t = cond(s)?.snow_type;
          return t ? (SNOW_TYPE_LABELS[t as SnowType] ?? t) : null;
        })),
        row("Snow humidity", sessions.map((s) => {
          const h = cond(s)?.snow_humidity_band;
          return h ? (HUMIDITY_LABELS[h as HumidityBand] ?? h) : null;
        })),
        row("Air humidity", sessions.map((s) => {
          const c = cond(s);
          if (c?.air_rh_pct != null) return `${Math.round(Number(c.air_rh_pct))} %`;
          return c?.air_humidity_band ? (HUMIDITY_LABELS[c.air_humidity_band as HumidityBand] ?? c.air_humidity_band) : null;
        })),
        row("New snow", sessions.map((s) => {
          const n = cond(s)?.new_snow_cm;
          return n == null ? null : `${Number(n)} cm`;
        })),
        row("Sky", sessions.map((s) => {
          const k = cond(s)?.sky;
          return k ? (SKY_LABELS[k as Sky] ?? k) : null;
        })),
        row("Track", sessions.map((s) => {
          const t = cond(s)?.track;
          return t ? (TRACK_LABELS[t as Track] ?? t) : null;
        })),
      ],
    },
    {
      // Last, and renamed (the owner's call, 12 December 2026). No Date or Venue rows:
      // each column's heading names the session's place and date.
      title: "Ski info",
      rows: [
        row("Skier", sessions.map((s) => s.skier?.name ?? me)),
        // Under the name, dashes when none is entered (the owner's request, 30 December 2026).
        ...(customerIds ? [{ ...row("Customer ID", customerIds), always: true }] : []),
        row("Skis", sessions.map((s) => s.ski?.name ?? null)),
        row("Technique", sessions.map((s) => TECHNIQUE_LABELS[s.technique as "classic"] ?? s.technique)),
        row("Kind", sessions.map((s) => MODE_LABELS[s.mode])),
        row("Event", sessions.map((s) => [s.event_name, s.event_result].filter(Boolean).join(" · ") || null)),
        // The day's activity in Strava (the owner's request). Two links always differ, so the row is never marked as differing.
        {
          ...row("Strava", sessions.map((s) => readStravaLink(s.strava_url ?? "").link ?? null)),
          differs: false,
          kind: "link",
        },
      ],
    },
  ];

  // A row empty in every column says nothing (Pace aside); a section with no rows goes too.
  return sections
    .map((sec) => ({ ...sec, rows: sec.rows.filter((r) => r.always || r.values.some((v) => v !== null)) }))
    .filter((sec) => sec.rows.length > 0);
}
