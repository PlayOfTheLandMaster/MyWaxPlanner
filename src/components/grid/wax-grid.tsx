"use client";

import { useEffect, useMemo, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { useIsClient } from "@/components/use-is-client";
import { parseTable } from "@/lib/skiers/rows";
import { PART_LABELS, dayLabel, type Part } from "@/lib/history/past-day";
import {
  WAX_FIELDS,
  WAX_FIELD_LABELS,
  blankWaxRow,
  isEmptyJob,
  techniqueOf,
  waxRowProblems,
  type Pair,
  type WaxField,
  type WaxRow,
} from "@/lib/trips/wax-rows";
import { saveWaxRows, type WaxRowResult } from "@/app/(app)/trips/grid-actions";

// Quick entry's wax jobs grid (the owner's request, Part 2): a row per skier
// on the trip, already filled with their pair. Real text boxes, as in the
// skiers grid (components/grid/skier-grid.tsx), for the same reasons.

export type GridSkier = { id: string; name: string; start: string };

type Props = {
  tripId: string;
  days: string[];
  startDay: string;
  venues: { id: string; name: string }[];
  venueId: string | null;
  skiers: GridSkier[];
  pairs: Pair[];
  glideWaxes: string[];
  gripWaxes: string[];
  waxers: string[];
  doneHref: string;
};

/** The cells a key moves between: the pair, then the five text cells. */
const COLS = ["ski", ...WAX_FIELDS] as const;
const WIDTHS: Record<(typeof COLS)[number], string> = {
  ski: "w-44",
  glide: "w-52",
  topcoat: "w-48",
  grip: "w-44",
  waxedBy: "w-32",
  notes: "w-52",
};
const LISTS: Partial<Record<WaxField, string>> = { glide: "wg-glide", topcoat: "wg-glide", grip: "wg-grip", waxedBy: "wg-waxers" };

let counter = 0;
const newKey = () => `w${Date.now().toString(36)}${(counter++).toString(36)}`;
const draftKey = (trip: string) => `wax.waxGrid:${trip}`;
type Draft = { day: string; part: Part; venueId: string; rows: WaxRow[] };

function readDraft(trip: string): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(draftKey(trip)) ?? "null") as Draft | null;
    return d && Array.isArray(d.rows) && d.rows.some((r) => !isEmptyJob(r)) ? d : null;
  } catch {
    return null;
  }
}

export function WaxGrid(props: Props) {
  if (!useIsClient()) return <p className="text-muted">Loading…</p>;
  return <Grid {...props} />;
}

function Grid({ tripId, days, startDay, venues, venueId, skiers, pairs, glideWaxes, gripWaxes, waxers, doneHref }: Props) {
  const fresh = () => skiers.map((k) => blankWaxRow(newKey(), k.id, k.start));
  const [draft] = useState(() => readDraft(tripId));
  const [day, setDay] = useState(draft && days.includes(draft.day) ? draft.day : startDay);
  const [part, setPart] = useState<Part>(draft?.part ?? "am");
  const [venue, setVenue] = useState(draft?.venueId ?? venueId ?? "");
  const [rows, setRows] = useState<WaxRow[]>(() => draft?.rows ?? fresh());
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [server, setServer] = useState<Map<string, WaxRowResult>>(new Map());
  const [summary, setSummary] = useState<{ saved: number; attention: number; error?: string; weather?: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [last, setLast] = useState<{ key: string; field: WaxField | "ski" } | null>(null);
  const table = useRef<HTMLTableElement>(null);
  const cellAt = (row: number, col: number) => table.current?.querySelector<HTMLElement>(`[data-r="${row}"][data-c="${col}"]`) ?? null;
  const nameOf = useMemo(() => new Map(skiers.map((k) => [k.id, k.name])), [skiers]);

  useEffect(() => {
    try {
      if (rows.some((r) => !isEmptyJob(r))) localStorage.setItem(draftKey(tripId), JSON.stringify({ day, part, venueId: venue, rows }));
      else localStorage.removeItem(draftKey(tripId));
    } catch {
      /* private mode: the grid still works, it is only not kept */
    }
  }, [rows, day, part, venue, tripId]);

  const jobs = rows.filter((r) => !r.skip && !isEmptyJob(r));
  const attention = jobs.filter((r) => Object.keys(waxRowProblems(r, pairs)).length > 0 || server.get(r.key)?.ok === false).length;

  function update(key: string, patch: Partial<WaxRow>) {
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
    setServer((m) => {
      if (!m.has(key)) return m;
      const next = new Map(m);
      next.delete(key);
      return next;
    });
  }

  function onKeyDown(e: KeyboardEvent<HTMLTableElement>) {
    const el = e.target as HTMLInputElement;
    if (el.dataset.r === undefined) return;
    const row = Number(el.dataset.r);
    const col = Number(el.dataset.c);
    const text = el.tagName === "INPUT";
    const go = (r: number, c: number) => {
      e.preventDefault();
      cellAt(r, c)?.focus();
    };
    if (e.key === "Enter" && text) go(row + (e.shiftKey ? -1 : 1), col);
    else if (e.key === "ArrowLeft" && (!text || (el.selectionStart === 0 && el.selectionEnd === 0))) go(row, col - 1);
    else if (e.key === "ArrowRight" && (!text || el.selectionStart === el.value.length)) go(row, col + 1);
  }

  /** A block pasted into a text cell fills across the text cells and down the rows below. */
  function onPaste(e: ClipboardEvent<HTMLInputElement>, row: number, field: WaxField) {
    const text = e.clipboardData.getData("text/plain");
    if (!/[\t\n]/.test(text.replace(/\n+$/, ""))) return;
    e.preventDefault();
    const table = parseTable(text);
    const start = WAX_FIELDS.indexOf(field);
    setRows((rs) =>
      rs.map((r, i) => {
        const cells = table[i - row];
        if (!cells) return r;
        const next = { ...r };
        cells.forEach((v, j) => {
          const f = WAX_FIELDS[start + j];
          if (f) next[f] = v.trim();
        });
        return next;
      }),
    );
  }

  function copyToTicked() {
    if (!last || last.field === "ski") return;
    const f = last.field;
    const value = rows.find((r) => r.key === last.key)?.[f] ?? "";
    setRows((rs) => rs.map((r) => (ticked.has(r.key) ? { ...r, [f]: value } : r)));
  }

  function addRow(skierId: string) {
    const k = skiers.find((s) => s.id === skierId);
    if (k) setRows((rs) => [...rs, blankWaxRow(newKey(), k.id, "")]);
  }

  async function save() {
    setSaving(true);
    setSummary(null);
    try {
      const res = await saveWaxRows(tripId, { day, part, venueId: venue }, jobs);
      if (res.error) {
        setSummary({ saved: 0, attention: jobs.length, error: res.error });
        return;
      }
      const ok = new Set(res.results.filter((r) => r.ok).map((r) => r.key));
      setServer(new Map(res.results.filter((r) => !r.ok).map((r) => [r.key, r])));
      // A saved row is cleared but stays, so the next day's jobs start from the same skiers.
      setRows((rs) => rs.map((r) => (ok.has(r.key) ? { ...blankWaxRow(r.key, r.skierId, r.ski), waxedBy: r.waxedBy } : r)));
      setTicked(new Set());
      setSummary({ saved: res.saved, attention: res.results.length - res.saved, weather: res.weather });
    } catch {
      setSummary({ saved: 0, attention: jobs.length, error: "Could not reach the server. Your rows are still here; try Save again." });
    } finally {
      setSaving(false);
    }
  }

  const field = "min-h-11 rounded-lg border border-line bg-surface px-3 text-base";
  const lastValue = last && last.field !== "ski" ? (rows.find((r) => r.key === last.key)?.[last.field] ?? "") : "";

  const pairPicker = (r: WaxRow, i: number, bad?: string, wide = false) => {
    const own = pairs.filter((p) => p.skier_id === r.skierId);
    return (
      <select
        data-r={i}
        data-c={0}
        value={r.ski}
        onChange={(e) => update(r.key, { ski: e.target.value })}
        onFocus={() => setLast({ key: r.key, field: "ski" })}
        aria-label={`Skis for ${nameOf.get(r.skierId) ?? "skier"}`}
        aria-invalid={bad ? true : undefined}
        className={`${wide ? "w-full" : WIDTHS.ski} ${field} ${bad ? "border-danger outline-2 outline-danger" : ""}`}
      >
        <option value="">{own.length ? "Pick a pair…" : "Classic or skate…"}</option>
        {own.length ? (
          own.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.technique === "classic" ? "classic" : "skate"})
            </option>
          ))
        ) : (
          <>
            <option value="classic">Classic (no pair)</option>
            <option value="skate">Skate (no pair)</option>
          </>
        )}
      </select>
    );
  };

  const textCell = (r: WaxRow, i: number, f: WaxField, bad?: string, wide = false) => {
    const off = f === "grip" && techniqueOf(r.ski, pairs) === "skate" && !r.grip;
    return (
      <input
        data-r={i}
        data-c={COLS.indexOf(f)}
        value={r[f]}
        disabled={off}
        placeholder={off ? "Skate" : undefined}
        onChange={(e) => update(r.key, { [f]: e.target.value })}
        onFocus={() => setLast({ key: r.key, field: f })}
        onPaste={(e) => onPaste(e, i, f)}
        list={LISTS[f]}
        autoComplete="off"
        aria-label={`${WAX_FIELD_LABELS[f]}, ${nameOf.get(r.skierId) ?? "skier"}`}
        aria-invalid={bad ? true : undefined}
        className={`${wide ? "w-full" : WIDTHS[f]} ${field} disabled:bg-tile disabled:text-muted ${bad ? "border-danger outline-2 outline-danger" : ""}`}
      />
    );
  };

  const messagesOf = (r: WaxRow) => {
    const lines = [...new Set(Object.values(waxRowProblems(r, pairs)))];
    const said = server.get(r.key);
    if (said && !said.ok && said.message) lines.push(said.message);
    return lines;
  };

  return (
    <div className="flex flex-col gap-3">
      {draft && !summary && (
        <p role="status" className="rounded-lg border border-line bg-surface p-3 text-sm">
          Rows you had not saved yet are back. They are not saved until you tap Save.
        </p>
      )}

      <section aria-label="When and where" className="grid grid-cols-1 gap-2 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Day
          <select value={day} onChange={(e) => setDay(e.target.value)} className={field}>
            {days.map((d) => (
              <option key={d} value={d}>
                {dayLabel(d)}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1 text-sm font-medium">Time</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["am", "pm"] as const).map((p) => (
              <label
                key={p}
                className="flex min-h-11 items-center justify-center rounded-lg border border-line px-2 text-sm font-semibold has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-on-accent"
              >
                <input type="radio" name="wg-part" checked={part === p} onChange={() => setPart(p)} className="sr-only" />
                {PART_LABELS[p]}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Venue
          <select value={venue} onChange={(e) => setVenue(e.target.value)} className={field} aria-invalid={venue ? undefined : true}>
            <option value="">Pick a venue…</option>
            {venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </label>
        <p className="text-sm text-muted sm:col-span-3">That day&apos;s weather at the venue is added to every job when you save.</p>
      </section>

      <p className="text-sm text-muted max-sm:hidden">
        A row per skier on the trip. Type a wax&apos;s name and pick it from your Wax box as it is suggested; a name not in your box is kept
        for that job only. Leave a row empty, or tick Skip, for a skier not waxed that day. Rows copied from a spreadsheet paste across from
        the box you paste into.
      </p>

      <div className="flex flex-wrap items-center gap-2 max-sm:hidden">
        <button
          type="button"
          disabled={ticked.size === 0 || !lastValue}
          onClick={copyToTicked}
          className="min-h-11 rounded-lg border border-line bg-surface px-4 text-sm font-semibold active:bg-tile disabled:opacity-50"
        >
          {lastValue ? `Copy “${lastValue.slice(0, 20)}” to ticked rows` : "Copy to ticked rows"}
        </button>
        <button
          type="button"
          onClick={() => setTicked(ticked.size === rows.length ? new Set() : new Set(rows.map((r) => r.key)))}
          className="min-h-11 rounded-lg border border-line bg-surface px-4 text-sm font-semibold active:bg-tile"
        >
          {ticked.size === rows.length ? "Untick all" : "Tick all"}
        </button>
        <AddRow skiers={skiers} onAdd={addRow} />
      </div>

      {/* Tablet and computer: the spreadsheet. */}
      <div className="relative left-1/2 w-[min(80rem,calc(100vw-2rem))] -translate-x-1/2 overflow-x-auto rounded-2xl border border-line bg-surface max-sm:hidden">
        <table ref={table} onKeyDown={onKeyDown} className="w-max border-collapse text-sm">
          <thead>
            <tr className="border-b border-line bg-tile text-left">
              <th className="sticky left-0 z-[1] bg-tile px-2 py-2">Skier</th>
              <th className="border-l border-line px-1 py-2 font-semibold">Skis</th>
              {WAX_FIELDS.map((f) => (
                <th key={f} className="border-l border-line px-1 py-2 font-semibold">
                  {WAX_FIELD_LABELS[f]}
                </th>
              ))}
              <th className="border-l border-line px-2 py-2 font-semibold">Skip</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const problems = waxRowProblems(r, pairs);
              const lines = messagesOf(r);
              return (
                <RowPair key={r.key} lines={lines} colSpan={COLS.length + 2} dim={r.skip}>
                  <td className="sticky left-0 z-[1] bg-surface px-2">
                    <label className="flex min-h-11 w-40 items-center gap-2">
                      <input
                        type="checkbox"
                        checked={ticked.has(r.key)}
                        onChange={(e) =>
                          setTicked((s) => {
                            const n = new Set(s);
                            if (e.target.checked) n.add(r.key);
                            else n.delete(r.key);
                            return n;
                          })
                        }
                        className="size-5"
                        aria-label={`Tick ${nameOf.get(r.skierId) ?? "row"}`}
                      />
                      <span className="truncate font-semibold">{nameOf.get(r.skierId) ?? "Not on the trip"}</span>
                    </label>
                  </td>
                  <td className="border-l border-line p-0.5">{pairPicker(r, i, problems.ski)}</td>
                  {WAX_FIELDS.map((f) => (
                    <td key={f} className="border-l border-line p-0.5">
                      {textCell(r, i, f, problems[f])}
                    </td>
                  ))}
                  <td className="border-l border-line px-2 text-center">
                    <input
                      type="checkbox"
                      checked={r.skip}
                      onChange={(e) => update(r.key, { skip: e.target.checked })}
                      className="size-5"
                      aria-label={`Skip ${nameOf.get(r.skierId) ?? "row"}`}
                    />
                  </td>
                </RowPair>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Phone: a card per skier, the same rows and the same Save. */}
      <ul className="flex flex-col gap-3 sm:hidden">
        {rows.map((r, i) => {
          const problems = waxRowProblems(r, pairs);
          const lines = messagesOf(r);
          return (
            <li
              key={r.key}
              className={`flex flex-col gap-2 rounded-2xl border bg-surface p-4 ${lines.length ? "border-danger" : "border-line"} ${r.skip ? "opacity-60" : ""}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-semibold">{nameOf.get(r.skierId) ?? "Not on the trip"}</span>
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input type="checkbox" checked={r.skip} onChange={(e) => update(r.key, { skip: e.target.checked })} className="size-5" />
                  Skip
                </label>
              </div>
              {!r.skip && (
                <>
                  <label className="flex flex-col gap-1 text-sm font-medium">
                    Skis
                    {pairPicker(r, i, problems.ski, true)}
                  </label>
                  {WAX_FIELDS.map((f) => (
                    <label key={f} className="flex flex-col gap-1 text-sm font-medium">
                      {WAX_FIELD_LABELS[f]}
                      {textCell(r, i, f, problems[f], true)}
                    </label>
                  ))}
                </>
              )}
              {lines.length > 0 && <p className="text-sm text-danger">{lines.join(" ")}</p>}
            </li>
          );
        })}
        <li>
          <AddRow skiers={skiers} onAdd={addRow} />
        </li>
      </ul>

      <datalist id="wg-glide">
        {glideWaxes.map((w) => (
          <option key={w} value={w} />
        ))}
      </datalist>
      <datalist id="wg-grip">
        {gripWaxes.map((w) => (
          <option key={w} value={w} />
        ))}
      </datalist>
      <datalist id="wg-waxers">
        {waxers.map((w) => (
          <option key={w} value={w} />
        ))}
      </datalist>

      {summary && (
        <p
          role="status"
          className={`rounded-lg border p-3 text-sm ${summary.error ? "border-danger text-danger" : "border-accent bg-tile"}`}
        >
          {summary.error ?? (
            <>
              <strong>
                {summary.saved} {summary.saved === 1 ? "wax job" : "wax jobs"} saved
                {summary.attention > 0 ? `, ${summary.attention} need${summary.attention === 1 ? "s" : ""} attention` : ""}.
              </strong>{" "}
              {summary.attention > 0
                ? `${summary.attention === 1 ? "It is" : "They are"} still in the grid, with what is wrong underneath.`
                : "They are on the trip's page and on the Sessions tab, waiting to be rated."}
              {summary.weather && <> {summary.weather}</>}
            </>
          )}
        </p>
      )}

      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-[5] -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-page px-4 py-3">
        <button
          type="button"
          onClick={save}
          disabled={saving || jobs.length === 0 || !venue}
          className="min-h-11 rounded-lg bg-accent px-5 font-semibold text-on-accent active:opacity-70 disabled:opacity-50"
        >
          {saving ? "Saving…" : `Save ${jobs.length} ${jobs.length === 1 ? "wax job" : "wax jobs"}`}
        </button>
        <span className="text-sm text-muted">
          {!venue
            ? "Pick a venue first"
            : attention > 0
              ? `${attention} need${attention === 1 ? "s" : ""} attention`
              : jobs.length > 0
                ? "All ready"
                : ""}
        </span>
        <Link href={doneHref} className="ml-auto inline-flex min-h-11 items-center text-sm text-link underline">
          Done
        </Link>
      </div>
    </div>
  );
}

function RowPair({ children, lines, colSpan, dim }: { children: React.ReactNode; lines: string[]; colSpan: number; dim: boolean }) {
  return (
    <>
      <tr className={`border-b border-line ${lines.length ? "bg-tile" : ""} ${dim ? "opacity-50" : ""}`}>{children}</tr>
      {lines.length > 0 && (
        <tr className="border-b border-line bg-tile">
          <td colSpan={colSpan} className="px-2 pb-2 text-sm text-danger">
            {lines.join(" ")}
          </td>
        </tr>
      )}
    </>
  );
}

/** A second row for a skier: two pairs waxed the same day (classic and skate). */
function AddRow({ skiers, onAdd }: { skiers: GridSkier[]; onAdd: (id: string) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-2 text-sm">
      <span className="font-semibold text-link">+ Another row for</span>
      <select
        value=""
        onChange={(e) => {
          if (e.target.value) onAdd(e.target.value);
        }}
        className="min-h-11 rounded-lg border border-line bg-surface px-3 text-base"
      >
        <option value="">Pick a skier…</option>
        {skiers.map((k) => (
          <option key={k.id} value={k.id}>
            {k.name}
          </option>
        ))}
      </select>
    </label>
  );
}
