"use client";

import { useSay } from "@/components/shop/say";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { ColumnSet } from "@/lib/chart/columns";
import type { ChartPref } from "@/lib/chart/prefs";
import { saveChartPref } from "@/app/(app)/chart-actions";

// Which columns a chart shows, and in what order: the choice itself
// (useColumns) and the Columns fold that changes it. Shared by DataChart and
// Admin's Wax details, whose cells are edited in place and so draws its own table.

// Remembered on the account (`accountPref`, the owner's request of 22
// December 2026: Chrome and the installed app kept separate choices), with a
// copy on this device (localStorage) so the chart draws at once. The
// account's copy wins when the page opens.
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
    /** Puts the account's copy on the device before the first client read, so the page draws with it (no flash, no hydration mismatch). */
    seed(value: T) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        cacheRaw = JSON.stringify(value);
        cacheValue = value;
      }
    },
    /** What this device has kept, or null when it has kept nothing. */
    stored(): unknown {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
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

// Which account copy each chart has already been seeded with on this page load.
const seeded = new Map<string, string>();

/** A chart's column choice, read from the device or the account and kept on both. */
export function useColumns(set: ColumnSet, storeKey: string, accountPref: ChartPref | null) {
  const { shown: shownStore, order: orderStore } = storesFor(set, storeKey);
  // The account's choice, made whole by the chart's own rules; the server draws with it too.
  const fromAccount = useMemo(
    () =>
      accountPref
        ? {
            shown: accountPref.columns ? set.readColumns(accountPref.columns) : set.first,
            order: accountPref.order ? set.readOrder(accountPref.order) : set.defaultOrder,
          }
        : null,
    [accountPref, set],
  );
  const seedKey = fromAccount ? JSON.stringify(fromAccount) : "";
  if (typeof window !== "undefined" && fromAccount && seeded.get(storeKey) !== seedKey) {
    seeded.set(storeKey, seedKey);
    shownStore.seed(fromAccount.shown);
    orderStore.seed(fromAccount.order);
  }
  const shown = useSyncExternalStore(shownStore.subscribe, shownStore.snapshot, () => fromAccount?.shown ?? set.first);
  const saved = useSyncExternalStore(orderStore.subscribe, orderStore.snapshot, () => fromAccount?.order ?? set.defaultOrder);

  // An account with no choice yet takes this device's, once, so a choice made before this change is not lost.
  useEffect(() => {
    if (accountPref) return;
    const columns = shownStore.stored();
    const order = orderStore.stored();
    if (columns == null && order == null) return;
    saveChartPref(storeKey, { columns: shownStore.snapshot(), order: orderStore.snapshot() }).catch(() => {});
  }, [accountPref, storeKey, shownStore, orderStore]);

  // Keeps a change on this device and on the account.
  const remember = (next: { shown?: string[]; order?: string[] }) => {
    if (next.shown) shownStore.save(next.shown);
    if (next.order) orderStore.save(next.order);
    saveChartPref(storeKey, { columns: next.shown ?? shown, order: next.order ?? saved }).catch(() => {});
  };
  return { set, shown, saved, remember };
}
export type ColumnChoice = ReturnType<typeof useColumns>;

/** The columns to draw, in order; one in `always` is drawn whatever is ticked. */
export function chosenColumns({ set, shown, saved }: Pick<ColumnChoice, "set" | "shown" | "saved">, always: string[] = []) {
  const byKey = new Map(set.columns.map((c) => [c.key, c]));
  return saved.filter((k) => shown.includes(k) || always.includes(k)).map((k) => byKey.get(k)!);
}

/** The Columns fold: tick what shows, drag by the grip to move. */
export function ColumnPicker({
  choice,
  fixedNote,
  always = [],
}: {
  choice: ColumnChoice;
  /** Which columns stay first. */
  fixedNote: string;
  /** Columns that cannot be unticked. */
  always?: string[];
}) {
  const { set, shown, saved, remember } = choice;
  const say = useSay();
  // While a row is being dragged, the order as it would land.
  const [dragging, setDragging] = useState<{ key: string; order: string[] } | null>(null);
  const order = dragging?.order ?? saved;
  const labels = useMemo(() => new Map(set.columns.map((c) => [c.key, c])), [set]);
  const rowRefs = useRef(new Map<string, HTMLLIElement>());

  const toggle = (key: string) => {
    const next = shown.includes(key) ? shown.filter((k) => k !== key) : [...shown, key];
    remember({ shown: set.readColumns(next.length ? next : set.first) });
  };
  // The place in the order under the finger: the first row whose middle is below it.
  const placeAt = (y: number) => {
    const i = order.findIndex((k) => {
      const box = rowRefs.current.get(k)?.getBoundingClientRect();
      return box ? y < box.top + box.height / 2 : false;
    });
    return i === -1 ? order.length : i;
  };

  return (
    <details className="rounded-xl border border-line bg-surface">
      <summary className="flex min-h-11 cursor-pointer items-center px-4 font-semibold">
        Columns <span className="ml-2 text-sm font-normal text-muted">{chosenColumns(choice, always).length} shown</span>
      </summary>
      <div className="flex flex-col gap-3 px-4 pb-4">
        <p className="text-sm text-muted">Tick what to show. Drag a column by its grip to move it; {say(fixedNote)}</p>
        <ul className="flex flex-col">
          {/* While dragging, rows move by CSS order alone and stay put in the page: a browser lets go of a pointer whose
              row is moved in the page, so the drop went unseen and the move was shown but never saved. */}
          {saved.map((k, i) => {
            const c = labels.get(k)!;
            const fixed = set.fixed.includes(k);
            return (
              <li
                key={k}
                ref={(el) => {
                  if (el) rowRefs.current.set(k, el);
                  else rowRefs.current.delete(k);
                }}
                style={dragging ? { order: order.indexOf(k) } : undefined}
                className={`flex items-center gap-2 border-b border-line last:border-b-0 ${dragging?.key === k ? "bg-tile" : ""}`}
              >
                {fixed ? (
                  <span aria-hidden className="w-11 shrink-0" />
                ) : (
                  // The grip alone takes the drag (touch-action none), so the rest of the list still scrolls and ticks.
                  <button
                    type="button"
                    aria-label={`Move ${say(c.label)}: arrow keys up or down`}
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
                      if (dragging) remember({ order: dragging.order });
                      setDragging(null);
                    }}
                    onPointerCancel={() => setDragging(null)}
                    onKeyDown={(e) => {
                      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
                      e.preventDefault();
                      remember({ order: set.moveColumn(saved, k, e.key === "ArrowUp" ? i - 1 : i + 1) });
                    }}
                  >
                    ⋮⋮
                  </button>
                )}
                <label className="flex min-h-11 flex-1 items-center gap-2 text-sm">
                  <input type="checkbox" checked={shown.includes(k) || always.includes(k)} disabled={always.includes(k)} onChange={() => toggle(k)} className="size-5" />
                  {say(c.label)}
                </label>
              </li>
            );
          })}
        </ul>
        <div className="flex gap-4 text-sm">
          <button type="button" onClick={() => remember({ shown: set.defaultOrder })} className="min-h-11 text-link underline">
            Show all
          </button>
          {/* Back to the first columns, in the usual order. */}
          <button
            type="button"
            onClick={() => remember({ shown: set.first, order: set.defaultOrder })}
            className="min-h-11 text-link underline"
          >
            Reset
          </button>
        </div>
      </div>
    </details>
  );
}
