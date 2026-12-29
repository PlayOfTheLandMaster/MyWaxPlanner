// Admin → Wax details: its columns, chosen and moved under Columns as on the
// other charts (the owner's request, 29 December 2026), and what each sorts by.

import { CATEGORY_LABELS, FLUORO_LABELS, HUMIDITY_LABELS, SNOW_TYPE_LABELS } from "@/lib/catalogue/labels";
import { columnSet, numCell, sortRows, textCell, type Cell } from "@/lib/chart/columns";
import type { SheetRow } from "./details";

export const SHEET_COLUMNS = columnSet(
  [
    { key: "brand", label: "Brand", first: true, kind: "text" },
    { key: "wax", label: "Wax", first: true, kind: "text" },
    { key: "type", label: "Type", first: true, kind: "text" },
    { key: "range", label: "Range", first: true, kind: "number" },
    { key: "iron", label: "Iron °C", first: true, kind: "number" },
    { key: "snow", label: "Snow types", first: true, kind: "text" },
    { key: "humidity", label: "Snow humidity", first: true, kind: "text" },
    { key: "fluoro", label: "Fluoro", first: true, kind: "text" },
  ],
  ["brand", "wax"],
);

/** The wax's name is the row: it always shows, and says when a change is saved. */
export const ALWAYS = ["wax"];

/** A printed range sorts by its warmer end, which is the end printed first ("−1 to −10 °C"). */
function rangeSort(range: string | null): number | null {
  const m = range?.match(/[+−-]?\d+(\.\d+)?/);
  return m ? Number(m[0].replace("−", "-")) : null;
}

function cells(r: SheetRow): Record<string, Cell> {
  return {
    brand: textCell(r.brand),
    wax: textCell(r.name),
    type: textCell(CATEGORY_LABELS[r.category as keyof typeof CATEGORY_LABELS] ?? r.category),
    range: numCell(rangeSort(r.range)),
    iron: numCell(r.iron_temp_c),
    snow: textCell(r.snow_types.map((s) => SNOW_TYPE_LABELS[s]).join(", ")),
    humidity: textCell(r.humidity_bands.map((h) => HUMIDITY_LABELS[h]).join(", ")),
    fluoro: textCell(FLUORO_LABELS[r.fluoro_status]),
  };
}

/** The waxes' ids in order; a wax with nothing in that column comes last. */
export function sheetOrder(rows: SheetRow[], key: string, dir: "asc" | "desc"): string[] {
  return sortRows(rows.map((r) => ({ id: r.id, cells: cells(r) })), key, dir).map((r) => r.id);
}
