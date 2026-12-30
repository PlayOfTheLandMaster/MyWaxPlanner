"use client";

import { useSay } from "@/components/shop/say";
import { useRouter } from "next/navigation";
import type React from "react";
import { useMemo, useState } from "react";
import { sortRows, type Cell, type ChartRow, type ColumnSet } from "@/lib/chart/columns";
import type { ChartPref } from "@/lib/chart/prefs";
import { useShowMore } from "@/components/show-more";
import { ColumnPicker, chosenColumns, useColumns } from "@/components/column-picker";

// A chart of rows with chosen columns: Wax box → Skis → Chart (the owner's
// request) and History. Which columns show, and in what order, is chosen
// under Columns (drag a row by its grip, the owner's choice over dragging the
// headings, which already sort and scroll) and remembered on this device; a
// heading sorts. The fixed columns stay put while the rest scrolls sideways.

export type Sort = { key: string; dir: "asc" | "desc" };

export function DataChart({
  set,
  storeKey,
  rows,
  initialSort,
  fixedNote,
  widths,
  stickyClass,
  renderCell,
  rowHref,
  onSort,
  accountPref = null,
}: {
  set: ColumnSet;
  /** Where this device keeps the choice: `${storeKey}Columns` and `${storeKey}Order`. */
  storeKey: string;
  rows: ChartRow[];
  initialSort: Sort;
  /** Said under Columns: which columns stay first. */
  fixedNote: string;
  /** A column's width classes; any column not named is min-w-32. */
  widths: Record<string, string>;
  /** The sticky classes for a fixed column, given the columns shown. */
  stickyClass: (key: string, shown: string[]) => string;
  /** A cell drawn other than as its text; undefined means the text. */
  renderCell?: (key: string, cell: NonNullable<Cell>, row: ChartRow) => React.ReactNode | undefined;
  /** Where tapping a row goes, if anywhere. */
  rowHref?: (row: ChartRow) => string;
  /** Told when a heading is tapped, for a chart whose rows wait to move until then. */
  onSort?: () => void;
  /** The choice saved on the account, read by the page; null when it has none. */
  accountPref?: ChartPref | null;
}) {
  const router = useRouter();
  const choice = useColumns(set, storeKey, accountPref);
  const { shown } = choice;
  const [sort, setSort] = useState<Sort>(initialSort);
  const say = useSay();
  const columns = chosenColumns(choice);
  const sorted = useMemo(() => sortRows(rows, sort.key, sort.dir), [rows, sort]);

  const { count, more } = useShowMore(sorted.length);

  const cellClass = (key: string) => `${widths[key] ?? "min-w-32"} ${stickyClass(key, shown)}`;

  return (
    <div className="flex flex-col gap-3">
      <ColumnPicker choice={choice} fixedNote={fixedNote} />

      <div className="overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-max min-w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-line">
              {columns.map((c) => {
                const on = sort.key === c.key;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    aria-sort={on ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
                    className={`bg-surface p-0 text-left font-semibold ${cellClass(c.key)}`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSort?.();
                        setSort(on ? { key: c.key, dir: sort.dir === "asc" ? "desc" : "asc" } : { key: c.key, dir: c.kind === "text" ? "asc" : "desc" });
                      }}
                      className="flex min-h-11 w-full items-center gap-1 px-3 text-left active:bg-tile"
                    >
                      {say(c.label)}
                      <span aria-hidden className="text-muted">
                        {on ? (sort.dir === "asc" ? "▲" : "▼") : ""}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.slice(0, count).map((r) => {
              const href = rowHref?.(r);
              return (
                <tr
                  key={r.id}
                  // The whole row opens it; a link in the row is the keyboard's and a screen reader's way in.
                  onClick={href ? (e) => !(e.target as HTMLElement).closest("a") && router.push(href) : undefined}
                  className={`group border-b border-line last:border-b-0 ${href ? "cursor-pointer" : ""}`}
                >
                  {columns.map((c) => {
                    const cell = r.cells[c.key];
                    return (
                      <td
                        key={c.key}
                        className={`bg-surface px-3 py-2 align-top ${href ? "group-active:bg-tile" : ""} ${cellClass(c.key)}`}
                      >
                        {!cell ? <span className="text-muted">–</span> : (renderCell?.(c.key, cell, r) ?? cell.text)}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {more}
    </div>
  );
}
