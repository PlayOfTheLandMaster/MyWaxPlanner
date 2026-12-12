// The confirm screen's rows: one per wax read off the photo, with the waxes on
// the list it could be. Pure, so what is preselected and when an iron
// temperature is asked for are tested.

import { isIroned } from "@/lib/catalogue/ironed";
import { rangeText } from "@/lib/wax-box/describe";
import { formatRange } from "@/lib/catalogue/labels";
import type { Match, MatchProduct } from "./match";
import type { ScanGroup } from "./read";
import type { TemperatureBasis } from "@/lib/catalogue/vocab";

export type ScanProduct = Omit<MatchProduct, "brand"> & {
  brand: { name: string; temperature_basis: TemperatureBasis };
  iron_temp_c: number | null;
  old_published_temp_min_c?: number | null;
  old_published_temp_max_c?: number | null;
  old_temp_min_c?: number | null;
  old_temp_max_c?: number | null;
};

export type ScanOption = {
  id: string;
  label: string;
  range: string | null;
  inBox: boolean;
  /** An ironed glide wax with no iron temperature, the maker's or the skier's own. */
  askIron: boolean;
};

export type ScanRow = {
  /** What was read, as read: "Swix · V40 Blue Extra". */
  read: string;
  readRange: string | null;
  where: string;
  partly: boolean;
  options: ScanOption[];
  /** The option ticked when the screen opens; null asks the skier to choose. */
  preselect: string | null;
};

export function scanRows<P extends ScanProduct>(
  matches: Match<P>[],
  group: ScanGroup,
  inBox: Set<string>,
  ownIron: Map<string, number | null | undefined>,
): ScanRow[] {
  return matches.map((m) => {
    const options = m.candidates.map(({ product: p }) => ({
      id: p.id,
      label: `${p.brand.name} ${p.name}`,
      range: rangeText(p),
      inBox: inBox.has(p.id),
      askIron: group === "glide" && isIroned(p.category, p.form) && p.iron_temp_c === null && (ownIron.get(p.id) ?? null) === null,
    }));
    const r = m.read;
    return {
      read: [r.brand, r.name].filter(Boolean).join(" · "),
      readRange: r.low_c !== null && r.high_c !== null ? formatRange(r.low_c, r.high_c) : null,
      where: r.where,
      partly: r.legible !== "clear",
      options,
      preselect: m.confident && options[0] ? options[0].id : null,
    };
  });
}
