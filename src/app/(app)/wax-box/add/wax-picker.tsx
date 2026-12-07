"use client";

import { useSyncExternalStore } from "react";
import { ThumbImg } from "@/components/thumb-img";
import { SubmitButton } from "@/components/submit-button";
import { readPicked, togglePicked, type Picked } from "@/lib/wax-box/picked";
import { addKnownWaxes } from "../actions";

// The shared list's results as tick boxes, and one Add for all of them (the
// workflow review: setting up a box was one round trip per wax). Ticks are
// kept in this browser tab while the skier searches again, since each search
// reloads the page, and cleared when they are added.

const KEY = "wax.addPicked";
const listeners = new Set<() => void>();
let cacheRaw: string | null = null;
let cacheValue: Picked[] = [];
const EMPTY: Picked[] = [];

function snapshot(): Picked[] {
  let raw: string | null = null;
  try {
    raw = sessionStorage.getItem(KEY);
  } catch {
    raw = cacheRaw;
  }
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    try {
      cacheValue = readPicked(raw ? JSON.parse(raw) : null);
    } catch {
      cacheValue = [];
    }
  }
  return cacheValue;
}
function save(list: Picked[]) {
  const raw = JSON.stringify(list);
  try {
    sessionStorage.setItem(KEY, raw);
  } catch {
    // Private window: the ticks last until the page is left.
    cacheRaw = raw;
    cacheValue = list;
  }
  listeners.forEach((fn) => fn());
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export type PickerRow = { id: string; title: string; detail: string; thumb: string | null };

export function WaxPicker({ rows }: { rows: PickerRow[] }) {
  const picked = useSyncExternalStore(subscribe, snapshot, () => EMPTY);
  const on = (id: string) => picked.some((p) => p.id === id);
  const n = picked.length;

  return (
    <>
      {rows.length > 0 && (
        <ul className="flex flex-col divide-y divide-line">
          {rows.map((r) => (
            <li key={r.id}>
              {/* The whole row is the tick box's label: a big target. */}
              <label className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-lg px-1 py-2 active:bg-tile ${on(r.id) ? "bg-tile" : ""}`}>
                <input
                  type="checkbox"
                  checked={on(r.id)}
                  onChange={() => save(togglePicked(picked, { id: r.id, label: r.title }))}
                  className="size-6 shrink-0"
                />
                {r.thumb && <ThumbImg src={r.thumb} alt="" loading="lazy" className="size-12 shrink-0 rounded-lg bg-tile object-cover" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{r.title}</span>
                  <span className="block truncate text-sm text-muted">{r.detail}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}

      {n > 0 && (
        // Kept in sight above the tab bar while the list scrolls under it.
        <form
          action={addKnownWaxes}
          onSubmit={() => save([])}
          className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 flex flex-col gap-2 rounded-xl border border-accent bg-surface p-3 shadow-lg"
        >
          {picked.map((p) => (
            <input key={p.id} type="hidden" name="product" value={p.id} />
          ))}
          <p className="text-sm">
            <span className="font-semibold">Ticked:</span> {picked.map((p) => p.label).join(", ")}
          </p>
          <div className="flex items-center gap-3">
            <SubmitButton
              pendingLabel="Adding…"
              className="min-h-11 flex-1 rounded-lg bg-accent px-4 font-semibold text-on-accent active:opacity-70 disabled:opacity-60"
            >
              {n === 1 ? "Add 1 wax to my box" : `Add ${n} waxes to my box`}
            </SubmitButton>
            <button type="button" onClick={() => save([])} className="min-h-11 shrink-0 px-2 text-sm text-link underline">
              Untick all
            </button>
          </div>
        </form>
      )}
    </>
  );
}
