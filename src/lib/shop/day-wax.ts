// Today's wax for a shop (the owner's request, 30 December 2026): set once on
// Today, and every wax job started that day begins with it. Pure, so the rules
// can be tested; the card and the wax job form do the drawing.

import { dayIn } from "@/lib/history/groups";
import { ironForWax, methodForWax } from "@/lib/history/iron";
import type { WaxOption } from "@/lib/history/load";
import { ZONE_ROLES, type Zone } from "@/lib/history/vocab";
import { SNOW_TYPE_LABELS } from "@/lib/catalogue/labels";
import { temp } from "@/lib/history/share";
import { readSnowCheck, type SnowCheck } from "@/lib/snow/check";
import { readExpected } from "@/lib/shop/wax-job";

export type DayWaxLayer = { zone: Zone; role: string; wax: string };
export type DayWhen = "today" | "tomorrow";
/** Where and when most customers will ski, the forecast's air then, and the snow as the shop left or corrected it. Both null when no forecast could be read: the place is kept all the same. */
export type DayPlace = { venue: string; venue_id: string; when: DayWhen; air: number | null; snow: SnowCheck | null; /** When the forecast was read (ISO); null when not known. */ read_at: string | null; /** The shop changed the snow by hand, so a refresh leaves it. */ corrected: boolean };
export type DayWax = { set_at: string; cleared: boolean; layers: DayWaxLayer[]; /** Null when only the waxes were chosen. */ place: DayPlace | null };

/** More than anyone puts on: the form's own limit is 30. */
export const MAX_DAY_LAYERS = 8;

const isZone = (z: unknown): z is Zone => z === "glide" || z === "grip";

/** What the organization's row holds, or null when there is none or it cannot be read. */
export function readDayWax(raw: unknown): DayWax | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { set_at, cleared, layers, place } = raw as Record<string, unknown>;
  if (typeof set_at !== "string" || Number.isNaN(Date.parse(set_at)) || !Array.isArray(layers)) return null;
  const read = layers.flatMap((l): DayWaxLayer[] => {
    const { zone, role, wax } = (l ?? {}) as Record<string, unknown>;
    return isZone(zone) && typeof wax === "string" && wax ? [{ zone, role: typeof role === "string" ? role : "", wax }] : [];
  });
  return read.length > 0 ? { set_at, cleared: cleared === true, layers: read, place: readPlace(place) } : null;
}

function readPlace(raw: unknown): DayPlace | null {
  const { venue, venue_id, when, air, snow, read_at, corrected } = (raw ?? {}) as Record<string, unknown>;
  const check = readSnowCheck(snow);
  // The first ones saved have the id with the snow only.
  const id = typeof venue_id === "string" ? venue_id : check?.venue_id;
  if (typeof venue !== "string" || !id) return null;
  const known = typeof air === "number" && check ? { air, snow: check, read_at: typeof read_at === "string" && !Number.isNaN(Date.parse(read_at)) ? read_at : null, corrected: corrected === true || check.measured } : { air: null, snow: null, read_at: null, corrected: false };
  return { venue, venue_id: id, when: when === "tomorrow" ? "tomorrow" : "today", ...known };
}

/** "Canmore Nordic Centre today: −8 °C, new snow". */
export function placeLine(p: DayPlace): string {
  return `${p.venue} ${dayLine(p)}`;
}

/** The same without the place, for under a heading that names it. */
export function dayLine(p: DayPlace): string {
  if (p.air === null || !p.snow) return p.when;
  return `${p.when}: ${temp(p.air)}, ${SNOW_TYPE_LABELS[p.snow.snow_type].split(",")[0].toLowerCase()}`;
}

/** The Expected temperature a wax job begins with: the forecast's air, when it is one the form takes. */
export function expectedFrom(p: DayPlace | null): number | null {
  const r = readExpected(p?.air);
  return "value" in r ? r.value : null;
}

/** The hour skiing starts: 10:00, as for a plan made ahead, or now when today is already later than that. */
export function skiStart(now: { date: string; time: string }, when: DayWhen): { date: string; time: string } {
  if (when === "tomorrow") return { date: new Date(Date.parse(`${now.date}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10), time: "10:00" };
  return now.time < "10:00" ? { date: now.date, time: "10:00" } : now;
}

/** Whether it is in use: set today, by the shop's own clock, and not cleared since. */
export function inUse(day: DayWax | null, now: Date, timeZone: string): boolean {
  return day !== null && !day.cleared && dayIn(day.set_at, timeZone) === dayIn(now, timeZone);
}

/** The layers whose wax is still in the box, in the order they go on. */
export function stillInBox(day: DayWax | null, waxes: Pick<WaxOption, "id">[]): DayWaxLayer[] {
  return (day?.layers ?? []).filter((l) => waxes.some((w) => w.id === l.wax));
}

/**
 * The layers for the waxes picked, glide first. The shop picks only waxes: a
 * layer's role is the day's wax itself (temperature, kick) where the wax can be
 * that and nothing else is yet, otherwise the first role the wax is made for.
 */
export function dayLayers(glide: string[], grip: string[], waxes: Pick<WaxOption, "id" | "group" | "layer_roles">[]): DayWaxLayer[] {
  const of = (zone: Zone, ids: string[]) => {
    const main = zone === "glide" ? "temperature" : "kick";
    let taken = false;
    return ids.flatMap((id): DayWaxLayer[] => {
      const wax = waxes.find((w) => w.id === id && w.group === zone);
      if (!wax) return [];
      const roles = ZONE_ROLES[zone].filter((r) => wax.layer_roles.includes(r));
      const role = !taken && (roles.includes(main) || (roles.length === 0 && ids.length === 1)) ? main : (roles.find((r) => r !== main) ?? roles[0] ?? "");
      if (role === main) taken = true;
      return [{ zone, role, wax: id }];
    });
  };
  return [...of("glide", glide), ...of("grip", grip)];
}

/** A wax job's layers from today's wax, each marked `day` until somebody changes it. */
export function prefilled(layers: DayWaxLayer[], waxes: WaxOption[]) {
  const out = layers.flatMap((l) => {
    const wax = waxes.find((w) => w.id === l.wax);
    if (!wax) return [];
    return [
      {
        zone: l.zone,
        layer_role: l.role,
        user_product_id: wax.id,
        custom_product: "",
        method: methodForWax(wax) ?? (l.zone === "glide" ? "iron" : "cork"),
        iron_temp_c: ironForWax("", undefined, wax),
        passes: "",
        scrape_brush_steps: "",
        day: true,
      },
    ];
  });
  return out;
}

export type JobStart = { layers: ReturnType<typeof prefilled>; expected: number | null; /** What the temperature is for, in words; missing with no temperature. */ expectedFor?: string };

/** What a wax job begins with: the day's waxes still in the box, and the forecast's air with them. */
export function jobStart(day: DayWax, waxes: WaxOption[]): JobStart {
  const layers = prefilled(stillInBox(day, waxes), waxes);
  const expected = layers.length > 0 ? expectedFrom(day.place) : null;
  return { layers, expected, ...(expected !== null && day.place && { expectedFor: placeLine(day.place) }) };
}

/**
 * The layers a pair of skis takes. Skate skis have no grip zone. A classic pair
 * that grips without wax (skin, zero, hairies) does not get the day's grip wax,
 * though a grip layer put on by hand stays.
 */
export function layersFor<L extends { zone: Zone; day?: boolean }>(layers: L[], technique: string, category: string | null | undefined): L[] {
  if (technique !== "classic") return layers.filter((l) => l.zone === "glide");
  if (!category || category === "waxable") return layers;
  return layers.filter((l) => l.zone === "glide" || !l.day);
}
