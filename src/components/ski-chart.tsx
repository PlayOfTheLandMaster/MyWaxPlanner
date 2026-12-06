"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CHART_COLUMNS, DEFAULT_ORDER, FIRST_COLUMNS, FIXED_COLUMNS, moveColumn, readColumns, readOrder, sortRows, type ChartRow } from "@/lib/skis/chart";
import { LocalTime } from "./local-time";

// Wax box → Skis → Chart: one row per pair (the owner's request). Which
// columns show, and in what order, is chosen under Columns (drag a row by its
// grip, the owner's choice over dragging the headings, which already sort and
// scroll) and remembered on this device; a heading sorts. Skier and Ski stay put while the rest scrolls sideways.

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
const shownStore = deviceStore("wax.skiChartColumns", readColumns, FIRST_COLUMNS);
const orderStore = deviceStore("wax.skiChartOrder", readOrder, DEFAULT_ORDER);
const LABELS = new Map(CHART_COLUMNS.map((c) => [c.key, c]));

// Skier and Ski keep their place on the left; their widths are fixed so the second can sit beside the first.
const STICKY: Record<string, string> = { skier: "w-28 min-w-28", ski: "w-40 min-w-40" };

export function SkiChart({ rows }: { rows: ChartRow[] }) {
  const shown = useSyncExternalStore(shownStore.subscribe, shownStore.snapshot, shownStore.server);
  const saved = useSyncExternalStore(orderStore.subscribe, orderStore.snapshot, orderStore.server);
  // While a row is being dragged, the order as it would land.
  const [dragging, setDragging] = useState<{ key: string; order: string[] } | null>(null);
  const order = dragging?.order ?? saved;
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" }>({ key: "skier", dir: "asc" });
  const columns = order.filter((k) => shown.includes(k)).map((k) => LABELS.get(k)!);
  const rowRefs = useRef(new Map<string, HTMLLIElement>());
  const sorted = useMemo(() => sortRows(rows, sort.key, sort.dir), [rows, sort]);
  const skierFirst = shown.includes("skier");

  const toggle = (key: string) => {
    const next = shown.includes(key) ? shown.filter((k) => k !== key) : [...shown, key];
    shownStore.save(readColumns(next.length ? next : FIRST_COLUMNS));
  };
  // The place in the order under the finger: the first row whose middle is below it.
  const placeAt = (y: number) => {
    const i = order.findIndex((k) => {
      const box = rowRefs.current.get(k)?.getBoundingClientRect();
      return box ? y < box.top + box.height / 2 : false;
    });
    return i === -1 ? order.length : i;
  };
  const sticky = (key: string) =>
    key === "skier" ? "sticky left-0 z-10" : key === "ski" ? `sticky z-10 ${skierFirst ? "left-28" : "left-0"}` : "";

  return (
    <div className="flex flex-col gap-3">
      <details className="rounded-xl border border-line bg-surface">
        <summary className="flex min-h-11 cursor-pointer items-center px-4 font-semibold">
          Columns <span className="ml-2 text-sm font-normal text-muted">{columns.length} shown</span>
        </summary>
        <div className="flex flex-col gap-3 px-4 pb-4">
          <p className="text-sm text-muted">Tick what to show. Drag a column by its grip to move it; Skier and Ski stay first.</p>
          <ul className="flex flex-col">
            {order.map((k, i) => {
              const c = LABELS.get(k)!;
              const fixed = FIXED_COLUMNS.includes(k);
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
                        const next = moveColumn(dragging.order, k, to > from ? to - 1 : to);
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
                        orderStore.save(moveColumn(saved, k, e.key === "ArrowUp" ? i - 1 : i + 1));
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
            <button type="button" onClick={() => shownStore.save(CHART_COLUMNS.map((c) => c.key))} className="min-h-11 text-link underline">
              Show all
            </button>
            {/* Back to the first columns, in the usual order. */}
            <button
              type="button"
              onClick={() => {
                shownStore.save(FIRST_COLUMNS);
                orderStore.save(DEFAULT_ORDER);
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
                    className={`bg-surface p-0 text-left font-semibold ${STICKY[c.key] ?? "min-w-32"} ${sticky(c.key)}`}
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
            {sorted.map((r) => (
              <tr key={r.id} className="border-b border-line last:border-b-0">
                {columns.map((c) => {
                  const cell = r.cells[c.key];
                  return (
                    <td key={c.key} className={`bg-surface px-3 py-2 align-top ${STICKY[c.key] ?? "min-w-32"} ${sticky(c.key)}`}>
                      {!cell ? (
                        <span className="text-muted">–</span>
                      ) : c.key === "ski" ? (
                        <Link href={`/wax-box/skis/${r.id}`} className="text-link underline">
                          {cell.text}
                        </Link>
                      ) : c.key === "waxed" ? (
                        <LocalTime iso={cell.text} format="date" />
                      ) : (
                        cell.text
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
