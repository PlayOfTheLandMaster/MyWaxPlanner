// Today's wax for a shop (the owner's request, 30 December 2026): set once on
// Today, and every wax job started that day begins with it. Pure, so the rules
// can be tested; the card and the wax job form do the drawing.

import { dayIn } from "@/lib/history/groups";
import { ironForWax, methodForWax } from "@/lib/history/iron";
import type { WaxOption } from "@/lib/history/load";
import { ZONE_ROLES, type Zone } from "@/lib/history/vocab";

export type DayWaxLayer = { zone: Zone; role: string; wax: string };
export type DayWax = { set_at: string; cleared: boolean; layers: DayWaxLayer[] };

/** More than anyone puts on: the form's own limit is 30. */
export const MAX_DAY_LAYERS = 8;

const isZone = (z: unknown): z is Zone => z === "glide" || z === "grip";

/** What the organization's row holds, or null when there is none or it cannot be read. */
export function readDayWax(raw: unknown): DayWax | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { set_at, cleared, layers } = raw as Record<string, unknown>;
  if (typeof set_at !== "string" || Number.isNaN(Date.parse(set_at)) || !Array.isArray(layers)) return null;
  const read = layers.flatMap((l): DayWaxLayer[] => {
    const { zone, role, wax } = (l ?? {}) as Record<string, unknown>;
    return isZone(zone) && typeof wax === "string" && wax ? [{ zone, role: typeof role === "string" ? role : "", wax }] : [];
  });
  return read.length > 0 ? { set_at, cleared: cleared === true, layers: read } : null;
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
