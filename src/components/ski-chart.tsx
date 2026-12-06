"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { CHART_COLUMNS, FIRST_COLUMNS, readColumns, sortRows, type ChartRow } from "@/lib/skis/chart";
import { LocalTime } from "./local-time";

// Wax box → Skis → Chart: one row per pair (the owner's request). Which
// columns show is chosen under Columns and remembered on this device; a
// heading sorts. Skier and Ski stay put while the rest scrolls sideways.

const KEY = "wax.skiChartColumns";
let cacheRaw: string | null = null;
let cacheValue: string[] = FIRST_COLUMNS;
const listeners = new Set<() => void>();
function snapshot(): string[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    raw = null;
  }
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    try {
      cacheValue = readColumns(raw ? JSON.parse(raw) : null);
    } catch {
      cacheValue = FIRST_COLUMNS;
    }
  }
  return cacheValue;
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
}
function save(cols: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(cols));
  } catch {
    // Private window: the choice lasts until the page is left.
    cacheRaw = JSON.stringify(cols);
    cacheValue = cols;
  }
  listeners.forEach((fn) => fn());
}

// Skier and Ski keep their place on the left; their widths are fixed so the second can sit beside the first.
const STICKY: Record<string, string> = { skier: "w-28 min-w-28", ski: "w-40 min-w-40" };

export function SkiChart({ rows }: { rows: ChartRow[] }) {
  const shown = useSyncExternalStore(subscribe, snapshot, () => FIRST_COLUMNS);
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" }>({ key: "skier", dir: "asc" });
  const columns = CHART_COLUMNS.filter((c) => shown.includes(c.key));
  const sorted = useMemo(() => sortRows(rows, sort.key, sort.dir), [rows, sort]);
  const skierFirst = shown.includes("skier");

  const toggle = (key: string) => {
    const next = shown.includes(key) ? shown.filter((k) => k !== key) : [...shown, key];
    save(readColumns(next.length ? next : FIRST_COLUMNS));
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
          <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-3">
            {CHART_COLUMNS.map((c) => (
              <label key={c.key} className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" checked={shown.includes(c.key)} onChange={() => toggle(c.key)} className="size-5" />
                {c.label}
              </label>
            ))}
          </div>
          <div className="flex gap-4 text-sm">
            <button type="button" onClick={() => save(CHART_COLUMNS.map((c) => c.key))} className="min-h-11 text-link underline">
              Show all
            </button>
            <button type="button" onClick={() => save(FIRST_COLUMNS)} className="min-h-11 text-link underline">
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
