"use client";

import { useRouter } from "next/navigation";
import type React from "react";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { sortRows, type Cell, type ChartRow, type ColumnSet } from "@/lib/chart/columns";

// A chart of rows with chosen columns: Wax box → Skis → Chart (the owner's
// request) and History. Which columns show, and in what order, is chosen
// under Columns (drag a row by its grip, the owner's choice over dragging the
// headings, which already sort and scroll) and remembered on this device; a
// heading sorts. The fixed columns stay put while the rest scrolls sideways.

// Remembered on this device: which columns show, and their order (localStorage).
function deviceStore<T>(key: string, read: (saved: unknown) => T, fallback: T) {
  let cacheRaw: string | null = null;
  let cacheValue = fallback;
  const listeners = new Set<() => void>();
  return {
    snapshot(): T {
      let raw: string | null = null;
      try {
        raw = localStorage.getItem(key);
      } catch {
        raw = cacheRaw;
      }
      if (raw !== cacheRaw) {
        cacheRaw = raw;
        try {
          cacheValue = read(raw ? JSON.parse(raw) : null);
        } catch {
          cacheValue = fallback;
        }
      }
      return cacheValue;
    },
    server: (): T => fallback,
    subscribe(fn: () => void) {
      listeners.add(fn);
      window.addEventListener("storage", fn);
      return () => {
        listeners.delete(fn);
        window.removeEventListener("storage", fn);
      };
    },
    save(value: T) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // Private window: the choice lasts until the page is left.
        cacheRaw = JSON.stringify(value);
        cacheValue = value;
      }
      listeners.forEach((fn) => fn());
    },
  };
}
const stores = new Map<string, { shown: ReturnType<typeof deviceStore<string[]>>; order: ReturnType<typeof deviceStore<string[]>> }>();
function storesFor(set: ColumnSet, key: string) {
  let s = stores.get(key);
  if (!s) {
    s = {
      shown: deviceStore(`${key}Columns`, set.readColumns, set.first),
      order: deviceStore(`${key}Order`, set.readOrder, set.defaultOrder),
    };
    stores.set(key, s);
  }
  return s;
}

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
}) {
  const { shown: shownStore, order: orderStore } = storesFor(set, storeKey);
  const router = useRouter();
  const shown = useSyncExternalStore(shownStore.subscribe, shownStore.snapshot, shownStore.server);
  const saved = useSyncExternalStore(orderStore.subscribe, orderStore.snapshot, orderStore.server);
  // While a row is being dragged, the order as it would land.
  const [dragging, setDragging] = useState<{ key: string; order: string[] } | null>(null);
  const order = dragging?.order ?? saved;
  const [sort, setSort] = useState<Sort>(initialSort);
  const labels = useMemo(() => new Map(set.columns.map((c) => [c.key, c])), [set]);
  const columns = order.filter((k) => shown.includes(k)).map((k) => labels.get(k)!);
  const rowRefs = useRef(new Map<string, HTMLLIElement>());
  const sorted = useMemo(() => sortRows(rows, sort.key, sort.dir), [rows, sort]);

  const toggle = (key: string) => {
    const next = shown.includes(key) ? shown.filter((k) => k !== key) : [...shown, key];
    shownStore.save(set.readColumns(next.length ? next : set.first));
  };
  // The place in the order under the finger: the first row whose middle is below it.
  const placeAt = (y: number) => {
    const i = order.findIndex((k) => {
      const box = rowRefs.current.get(k)?.getBoundingClientRect();
      return box ? y < box.top + box.height / 2 : false;
    });
    return i === -1 ? order.length : i;
  };
  const cellClass = (key: string) => `${widths[key] ?? "min-w-32"} ${stickyClass(key, shown)}`;

  return (
    <div className="flex flex-col gap-3">
      <details className="rounded-xl border border-line bg-surface">
        <summary className="flex min-h-11 cursor-pointer items-center px-4 font-semibold">
          Columns <span className="ml-2 text-sm font-normal text-muted">{columns.length} shown</span>
        </summary>
        <div className="flex flex-col gap-3 px-4 pb-4">
          <p className="text-sm text-muted">Tick what to show. Drag a column by its grip to move it; {fixedNote}</p>
          <ul className="flex flex-col">
            {order.map((k, i) => {
              const c = labels.get(k)!;
              const fixed = set.fixed.includes(k);
              return (
                <li
                  key={k}
                  ref={(el) => {
                    if (el) rowRefs.current.set(k, el);
                    else rowRefs.current.delete(k);
                  }}
                  className={`flex items-center gap-2 border-b border-line last:border-b-0 ${dragging?.key === k ? "bg-tile" : ""}`}
                >
                  {fixed ? (
                    <span aria-hidden className="w-11 shrink-0" />
                  ) : (
                    // The grip alone takes the drag (touch-action none), so the rest of the list still scrolls and ticks.
                    <button
                      type="button"
                      aria-label={`Move ${c.label}: arrow keys up or down`}
                      className="flex min-h-11 w-11 shrink-0 cursor-grab touch-none items-center justify-center text-lg text-muted active:cursor-grabbing"
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        setDragging({ key: k, order: saved });
                      }}
                      onPointerMove={(e) => {
                        if (dragging?.key !== k) return;
                        const to = placeAt(e.clientY);
                        const from = dragging.order.indexOf(k);
                        const next = set.moveColumn(dragging.order, k, to > from ? to - 1 : to);
                        if (next.join() !== dragging.order.join()) setDragging({ key: k, order: next });
                      }}
                      onPointerUp={() => {
                        if (dragging) orderStore.save(dragging.order);
                        setDragging(null);
                      }}
                      onPointerCancel={() => setDragging(null)}
                      onKeyDown={(e) => {
                        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
                        e.preventDefault();
                        orderStore.save(set.moveColumn(saved, k, e.key === "ArrowUp" ? i - 1 : i + 1));
                      }}
                    >
                      ⋮⋮
                    </button>
                  )}
                  <label className="flex min-h-11 flex-1 items-center gap-2 text-sm">
                    <input type="checkbox" checked={shown.includes(k)} onChange={() => toggle(k)} className="size-5" />
                    {c.label}
                  </label>
                </li>
              );
            })}
          </ul>
          <div className="flex gap-4 text-sm">
            <button type="button" onClick={() => shownStore.save(set.defaultOrder)} className="min-h-11 text-link underline">
              Show all
            </button>
            {/* Back to the first columns, in the usual order. */}
            <button
              type="button"
              onClick={() => {
                shownStore.save(set.first);
                orderStore.save(set.defaultOrder);
              }}
              className="min-h-11 text-link underline"
            >
              Reset
            </button>
          </div>
        </div>
      </details>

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
                      onClick={() =>
                        setSort(on ? { key: c.key, dir: sort.dir === "asc" ? "desc" : "asc" } : { key: c.key, dir: c.kind === "text" ? "asc" : "desc" })
                      }
                      className="flex min-h-11 w-full items-center gap-1 px-3 text-left active:bg-tile"
                    >
                      {c.label}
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
            {sorted.map((r) => {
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
    </div>
  );
}
