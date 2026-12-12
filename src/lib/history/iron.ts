// The iron temperature a layer shows when its wax is chosen or changed. Pure,
// so it can be tested. The wax's own figure (the maker's, else the skier's
// own) replaces one that came from the wax before; a number the person typed
// in themselves is never overwritten.

import { isIroned } from "@/lib/catalogue/ironed";

type Ironed = { iron_temp_c: number | null } | undefined;

export function ironForWax(current: string, before: Ironed, next: Ironed): string {
  const fromBefore = before?.iron_temp_c != null ? String(before.iron_temp_c) : "";
  // Typed by hand: something other than the old wax's own figure.
  if (current.trim() !== "" && current.trim() !== fromBefore) return current;
  return next?.iron_temp_c != null ? String(next.iron_temp_c) : "";
}

/**
 * How a wax goes on, from what it is, for the Method pull-down when the wax
 * is chosen: a liquid is "Liquid" and a spray "Spray", never ironed (a liquid
 * glide saved as Ironed on 29 November 2026, as the pull-down started on Ironed
 * for every glide layer); a maker's roto-wool wax is brushed in; another wax
 * that is ironed (isIroned) is "Ironed". Null when the wax does not say, so
 * the pull-down keeps what it shows.
 */
export type HowApplied = { category?: string | null; form?: string | null; roto_wool?: boolean | null } | undefined;

export function methodForWax(wax: HowApplied): string | null {
  if (!wax) return null;
  if (wax.form === "liquid") return "liquid";
  if (wax.form === "spray") return "spray";
  if (wax.roto_wool) return "brush";
  if (wax.category && isIroned(wax.category, wax.form)) return "iron";
  return null;
}
