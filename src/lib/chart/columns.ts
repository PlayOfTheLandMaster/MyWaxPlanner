// A chart of rows and chosen columns, shared by Wax box → Skis → Chart and
// History. Pure, so the column choice, the order and the sorting are tested;
// components/data-chart.tsx draws it.

export type ChartColumn = {
  key: string;
  label: string;
  /** Ticked the first time; every other column is offered under Columns. */
  first: boolean;
  /** How the column sorts: text A–Z, a number, or a date. */
  kind: "text" | "number" | "date";
};

/** One cell: what is shown, and (for dates and numbers) what it sorts by. Null is "–"; a null sort is words in place of a value, sorted with the empty ones. */
export type Cell = { text: string; sort: string | number | null } | null;
export type ChartRow = { id: string; cells: Record<string, Cell> };

/** Rows sorted on one column; empty cells always last, whichever way. */
export function sortRows(rows: ChartRow[], key: string, dir: "asc" | "desc"): ChartRow[] {
  const sign = dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = a.cells[key]?.sort ?? null;
    const y = b.cells[key]?.sort ?? null;
    if (x === null || y === null) return x !== null ? -1 : y !== null ? 1 : 0;
    return (x < y ? -1 : x > y ? 1 : 0) * sign;
  });
}

export type ColumnSet = {
  columns: ChartColumn[];
  /** The columns that stay first, where they stick while the rest scrolls; never moved. */
  fixed: string[];
  first: string[];
  defaultOrder: string[];
  readColumns(saved: unknown): string[];
  readOrder(saved: unknown): string[];
  moveColumn(order: string[], key: string, to: number): string[];
};

/**
 * The rules for one chart's columns: what a device may have saved, and how a column moves.
 * `split` names a column that has since become others, so a choice saved with it keeps them in its place.
 */
export function columnSet(columns: ChartColumn[], fixed: string[], split: Record<string, string[]> = {}): ColumnSet {
  const now = (saved: unknown[]) => saved.flatMap((k) => (typeof k === "string" && Object.hasOwn(split, k) ? split[k] : [k]));
  const keys = columns.map((c) => c.key);
  const first = columns.filter((c) => c.first).map((c) => c.key);
  const movable = keys.filter((k) => !fixed.includes(k));
  return {
    columns,
    fixed,
    first,
    defaultOrder: keys,
    /** The columns saved on a device, kept only if they still exist; else the first set. */
    readColumns(saved) {
      if (!Array.isArray(saved)) return first;
      const kept = now(saved).filter((k): k is string => typeof k === "string" && keys.includes(k));
      return kept.length > 0 ? keys.filter((k) => kept.includes(k)) : first;
    },
    /**
     * The order saved on a device, made whole: the fixed columns first, then
     * the saved keys that still exist in their saved order, and any column
     * added since right after the one it usually follows.
     */
    readOrder(saved) {
      const kept = Array.isArray(saved) ? now(saved).filter((k): k is string => typeof k === "string" && movable.includes(k)) : [];
      const unique = [...new Set(kept)];
      const order = [...fixed, ...unique];
      keys.forEach((k, i) => {
        if (order.includes(k)) return;
        const after = keys.slice(0, i).findLast((b) => order.includes(b));
        order.splice(Math.max(after ? order.indexOf(after) + 1 : 0, fixed.length), 0, k);
      });
      return order;
    },
    /** The order with one movable column put at another's place (`to` is an index in the whole order). */
    moveColumn(order, key, to) {
      if (fixed.includes(key) || !order.includes(key)) return order;
      const rest = order.filter((k) => k !== key);
      const at = Math.min(Math.max(to, fixed.length), rest.length);
      return [...rest.slice(0, at), key, ...rest.slice(at)];
    },
  };
}

export const textCell = (v: string | null | undefined): Cell => (v ? { text: v, sort: v.toLowerCase() } : null);
export const numCell = (v: number | null | undefined, shown?: string): Cell =>
  typeof v === "number" && Number.isFinite(v) ? { text: shown ?? String(v), sort: v } : null;
/** A temperature as the app writes one: "+2", "−5". */
export const signed = (n: number) => `${n > 0 ? "+" : ""}${n}`.replace("-", "−");
