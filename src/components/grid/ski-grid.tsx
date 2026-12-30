"use client";

import { useSay } from "@/components/shop/say";
import { useEffect, useMemo, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { useIsClient } from "@/components/use-is-client";
import { parseTable } from "@/lib/skiers/rows";
import { SKI_BRANDS } from "@/lib/skis/input";
import {
  CATEGORY_CHOICES,
  SKI_FIELD_LABELS,
  SKI_GRID_FIELDS,
  blankSkiRow,
  defaultSkiName,
  isBlankSki,
  placeSkiTable,
  readCategory,
  skiRowProblems,
  type GridSkier,
  type SkiGridField,
  type SkiRow,
} from "@/lib/skis/grid-rows";
import { saveSkiRows, type RowResult } from "@/app/(app)/account/organizations/grid-actions";
import { btn, btnSecondary, stickyBar, textBox } from "@/components/ui";

// Quick entry's Skis grid (the UX plan's layout 3, part 3): a row per pair,
// the Skiers grid's way (`skier-grid.tsx`): real text boxes, Tab, Enter and the
// arrows added, a pasted block filling across and down, kept on the device
// until saved. Under 640 px it is a one-pair form calling the same save.

type Props = {
  organizationId: string;
  organizationName: string;
  skiers: GridSkier[];
  doneHref: string;
};

const START_ROWS = 8;
const WIDTHS: Record<SkiGridField, string> = {
  skier: "w-40",
  name: "w-44",
  technique: "w-32",
  category: "w-32",
  brand: "w-32",
  model: "w-40",
  length: "w-24",
  notes: "w-52",
};
const LISTS: Partial<Record<SkiGridField, string>> = {
  skier: "skig-skiers",
  technique: "skig-techniques",
  category: "skig-grip",
  brand: "skig-brands",
};

let counter = 0;
const newKey = () => `s${Date.now().toString(36)}${(counter++).toString(36)}`;
const freshRows = (n: number) => Array.from({ length: n }, () => blankSkiRow(newKey()));
const draftKey = (org: string) => `wax.skiGrid:${org}`;

function readDraft(org: string): SkiRow[] | null {
  try {
    const raw = localStorage.getItem(draftKey(org));
    const rows = raw ? (JSON.parse(raw) as SkiRow[]) : null;
    return Array.isArray(rows) && rows.some((r) => !isBlankSki(r)) ? rows : null;
  } catch {
    return null;
  }
}

export function SkiGrid(props: Props) {
  // The draft lives on this device, so the grid draws only in the browser.
  if (!useIsClient()) return <p className="text-muted">Loading…</p>;
  return (
    <>
      <div className="max-sm:hidden">
        <Grid {...props} />
      </div>
      <div className="sm:hidden">
        <PhoneEntry {...props} />
      </div>
    </>
  );
}

function Grid({ organizationId, organizationName, skiers, doneHref }: Props) {
  const [restored] = useState(() => readDraft(organizationId) !== null);
  const [rows, setRows] = useState<SkiRow[]>(() => readDraft(organizationId) ?? freshRows(START_ROWS));
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const say = useSay();
  const [server, setServer] = useState<Map<string, RowResult>>(new Map());
  const [summary, setSummary] = useState<{ saved: number; attention: number; error?: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [last, setLast] = useState<{ key: string; field: SkiGridField } | null>(null);
  const focusNext = useRef<{ row: number; col: number } | null>(null);
  const table = useRef<HTMLTableElement>(null);
  const cellAt = (row: number, col: number) => table.current?.querySelector<HTMLInputElement>(`[data-r="${row}"][data-c="${col}"]`) ?? null;

  useEffect(() => {
    try {
      if (rows.some((r) => !isBlankSki(r))) localStorage.setItem(draftKey(organizationId), JSON.stringify(rows));
      else localStorage.removeItem(draftKey(organizationId));
    } catch {
      /* private mode: the grid still works, it is only not kept */
    }
  }, [rows, organizationId]);

  useEffect(() => {
    if (!focusNext.current) return;
    const { row, col } = focusNext.current;
    focusNext.current = null;
    cellAt(row, col)?.focus();
  });

  const problemsOf = useMemo(() => new Map(rows.map((r) => [r.key, skiRowProblems(r, skiers)])), [rows, skiers]);
  const filled = rows.filter((r) => !isBlankSki(r));
  const attention = filled.filter((r) => Object.keys(problemsOf.get(r.key) ?? {}).length > 0 || server.get(r.key)?.ok === false).length;

  function update(key: string, field: SkiGridField, value: string) {
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
    setServer((m) => {
      if (!m.has(key)) return m;
      const next = new Map(m);
      next.delete(key);
      return next;
    });
  }

  function move(row: number, col: number) {
    if (row < 0 || col < 0 || col >= SKI_GRID_FIELDS.length) return;
    if (row >= rows.length) {
      setRows((rs) => [...rs, ...freshRows(row - rs.length + 1)]);
      focusNext.current = { row, col };
      return;
    }
    cellAt(row, col)?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLTableElement>) {
    const el = e.target as HTMLInputElement;
    if (el.dataset.r === undefined) return;
    const row = Number(el.dataset.r);
    const col = Number(el.dataset.c);
    const atStart = el.selectionStart === 0 && el.selectionEnd === 0;
    const atEnd = el.selectionStart === el.value.length;
    if (e.key === "Enter") {
      e.preventDefault();
      move(e.shiftKey ? row - 1 : row + 1, col);
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !el.list) {
      e.preventDefault();
      move(e.key === "ArrowDown" ? row + 1 : row - 1, col);
    } else if (e.key === "ArrowLeft" && atStart) {
      e.preventDefault();
      move(row, col - 1);
    } else if (e.key === "ArrowRight" && atEnd) {
      e.preventDefault();
      move(row, col + 1);
    }
  }

  /** A block from a spreadsheet: tabs or line breaks. A single word pastes as usual. */
  function onPaste(e: ClipboardEvent<HTMLInputElement>, row: number, field: SkiGridField) {
    const text = e.clipboardData.getData("text/plain");
    if (!/[\t\n]/.test(text.replace(/\n+$/, ""))) return;
    e.preventDefault();
    setRows((rs) => placeSkiTable(rs, parseTable(text), { row, field }, newKey));
    setServer(new Map());
  }

  async function importFile(file: File) {
    const text = await file.text();
    const at = rows.findIndex(isBlankSki);
    setRows((rs) => placeSkiTable(rs, parseTable(text), { row: at < 0 ? rs.length : at, field: "skier" }, newKey));
  }

  function copyToTicked() {
    if (!last) return;
    const value = rows.find((r) => r.key === last.key)?.[last.field] ?? "";
    setRows((rs) => rs.map((r) => (ticked.has(r.key) ? { ...r, [last.field]: value } : r)));
  }

  function removeTicked() {
    setRows((rs) => {
      const left = rs.filter((r) => !ticked.has(r.key));
      return left.length ? left : freshRows(START_ROWS);
    });
    setTicked(new Set());
  }

  async function save() {
    setSaving(true);
    setSummary(null);
    try {
      const res = await saveSkiRows(organizationId, filled);
      if (res.error) {
        setSummary({ saved: 0, attention: filled.length, error: res.error });
        return;
      }
      const byKey = new Map(res.results.map((r) => [r.key, r]));
      const kept = rows.filter((r) => !isBlankSki(r) && byKey.get(r.key)?.ok !== true);
      setServer(new Map(res.results.filter((r) => !r.ok).map((r) => [r.key, r])));
      setRows(kept.length ? [...kept, ...freshRows(2)] : freshRows(START_ROWS));
      setTicked(new Set());
      setSummary({ saved: res.saved, attention: kept.length });
    } catch {
      // A dropped connection or a new deploy: the rows stay, nothing is lost.
      setSummary({ saved: 0, attention: filled.length, error: "Could not reach the server. Your rows are still here; try Save again." });
    } finally {
      setSaving(false);
    }
  }

  const lastValue = last ? (rows.find((r) => r.key === last.key)?.[last.field] ?? "") : "";

  return (
    <div className="flex flex-col gap-3">
      {restored && !summary && (
        <p role="status" className="rounded-lg border border-line bg-surface p-3 text-sm">
          Rows you had not saved yet are back. They are not saved until you tap Save.
        </p>
      )}
      <p className="text-sm text-muted">
        A row per pair. Type, or copy rows from Excel, Numbers or Google Sheets and paste into a box: they fill across and down from there. A
        first line of headings ({say("Skier")}, Maker, Grip type…) is matched by name. A pair left unnamed is called by its maker and kind, such as
        “Fischer skate”. Tab moves right, Enter moves down.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-line bg-surface px-4 text-sm font-semibold active:bg-tile">
          Import a CSV file
          <input
            type="file"
            accept=".csv,.txt,text/csv,text/plain"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void importFile(f);
              e.target.value = "";
            }}
          />
        </label>
        <button type="button" onClick={() => setRows((rs) => [...rs, ...freshRows(5)])} className={btnSecondary}>
          + 5 rows
        </button>
        <button type="button" disabled={ticked.size === 0 || !last} onClick={copyToTicked} className={btnSecondary}>
          {last && lastValue ? `Copy “${lastValue.slice(0, 16)}” to ticked rows` : "Copy to ticked rows"}
        </button>
        <button
          type="button"
          disabled={ticked.size === 0}
          onClick={removeTicked}
          className="min-h-11 rounded-lg border border-line bg-surface px-4 text-sm font-semibold text-danger active:bg-tile disabled:opacity-50"
        >
          Remove ticked rows
        </button>
      </div>

      <div className="relative left-1/2 w-[min(80rem,calc(100vw-2rem))] lg:w-[min(80rem,calc(100vw-16rem))] -translate-x-1/2 overflow-x-auto rounded-2xl border border-line bg-surface">
        <table ref={table} onKeyDown={onKeyDown} className="w-max border-collapse text-sm">
          <thead>
            <tr className="border-b border-line bg-tile text-left">
              <th className="sticky left-0 z-[1] w-16 bg-tile px-2 py-2">
                <span className="sr-only">Tick</span>
              </th>
              {SKI_GRID_FIELDS.map((f) => (
                <th key={f} className={`${WIDTHS[f]} px-1 py-2 font-semibold`}>
                  {say(SKI_FIELD_LABELS[f])}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => {
              const problems = problemsOf.get(r.key) ?? {};
              const lines = [...new Set(Object.values(problems))];
              const said = server.get(r.key);
              if (said && !said.ok && said.message && !lines.length) lines.push(said.message);
              const flagged = lines.length > 0;
              return (
                <RowLines
                  key={r.key}
                  row={r}
                  index={ri}
                  problems={problems}
                  messages={lines}
                  flagged={flagged}
                  ticked={ticked.has(r.key)}
                  onTick={(on) =>
                    setTicked((s) => {
                      const n = new Set(s);
                      if (on) n.add(r.key);
                      else n.delete(r.key);
                      return n;
                    })
                  }
                  onChange={update}
                  onFocusCell={(field) => setLast({ key: r.key, field })}
                  onPaste={onPaste}
                />
              );
            })}
          </tbody>
        </table>
        <Lists skiers={skiers} />
      </div>

      {summary && (
        <p role="status" className={`rounded-lg border p-3 text-sm ${summary.error ? "border-danger text-danger" : "border-accent bg-tile"}`}>
          {summary.error ?? (
            <>
              <strong>
                {summary.saved} saved{summary.attention > 0 ? `, ${summary.attention} need${summary.attention === 1 ? "s" : ""} attention` : ""}.
              </strong>{" "}
              {summary.attention > 0
                ? `${summary.attention === 1 ? "It is" : "They are"} still in the grid, with what is wrong underneath.`
                : "They are on Wax box → Skis."}
            </>
          )}
        </p>
      )}

      <div className={`${stickyBar} flex flex-wrap items-center gap-3`}>
        <button type="button" onClick={save} disabled={saving || filled.length === 0} className={btn}>
          {saving ? "Saving…" : `Save ${filled.length} ${filled.length === 1 ? "pair" : "pairs"}`}
        </button>
        <span className="text-sm text-muted">
          {attention > 0 ? `${attention} need${attention === 1 ? "s" : ""} attention` : filled.length > 0 ? `All ready for ${organizationName}` : ""}
        </span>
        <Link href={doneHref} className="ml-auto inline-flex min-h-11 items-center text-sm text-link underline">
          Done
        </Link>
      </div>
    </div>
  );
}

function Lists({ skiers }: { skiers: GridSkier[] }) {
  return (
    <>
      <datalist id="skig-skiers">
        {skiers.map((k) => (
          <option key={k.id} value={k.name} />
        ))}
      </datalist>
      <datalist id="skig-techniques">
        <option value="Skate" />
        <option value="Classic" />
      </datalist>
      <datalist id="skig-grip">
        {CATEGORY_CHOICES.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <datalist id="skig-brands">
        {SKI_BRANDS.map((b) => (
          <option key={b} value={b} />
        ))}
      </datalist>
    </>
  );
}

function RowLines({
  row,
  index,
  problems,
  messages,
  flagged,
  ticked,
  onTick,
  onChange,
  onFocusCell,
  onPaste,
}: {
  row: SkiRow;
  index: number;
  problems: Partial<Record<SkiGridField, string>>;
  messages: string[];
  flagged: boolean;
  ticked: boolean;
  onTick: (on: boolean) => void;
  onChange: (key: string, field: SkiGridField, value: string) => void;
  onFocusCell: (field: SkiGridField) => void;
  onPaste: (e: ClipboardEvent<HTMLInputElement>, row: number, field: SkiGridField) => void;
}) {
  const unnamed = !isBlankSki(row) && !row.name.trim() ? defaultSkiName(row) : "";
  const say = useSay();
  return (
    <>
      <tr className={`border-b border-line ${flagged ? "bg-tile" : ""}`}>
        <td className="sticky left-0 z-[1] bg-inherit px-2">
          <label className="flex min-h-11 items-center gap-2 bg-surface">
            <input type="checkbox" checked={ticked} onChange={(e) => onTick(e.target.checked)} className="size-5" aria-label={`Tick row ${index + 1}`} />
            <span className="text-xs text-muted">{index + 1}</span>
          </label>
        </td>
        {SKI_GRID_FIELDS.map((f, ci) => {
          const bad = problems[f];
          return (
            <td key={f} className="p-0.5">
              <input
                data-r={index}
                data-c={ci}
                aria-label={`${say(SKI_FIELD_LABELS[f])}, row ${index + 1}`}
                aria-invalid={bad ? true : undefined}
                onFocus={() => onFocusCell(f)}
                value={row[f]}
                onChange={(e) => onChange(row.key, f, e.target.value)}
                onPaste={(e) => onPaste(e, index, f)}
                list={LISTS[f]}
                placeholder={f === "name" ? unnamed : undefined}
                inputMode={f === "length" ? "numeric" : undefined}
                autoComplete="off"
                autoCapitalize="words"
                className={`${WIDTHS[f]} min-h-11 rounded-md border bg-surface px-2 text-base ${bad ? "border-danger outline-2 outline-danger" : "border-transparent focus:border-accent"}`}
              />
            </td>
          );
        })}
      </tr>
      {messages.length > 0 && (
        <tr className="border-b border-line bg-tile">
          <td />
          <td colSpan={SKI_GRID_FIELDS.length} className="px-2 pb-2 text-sm text-danger">
            {say(messages.join(" "))}
          </td>
        </tr>
      )}
    </>
  );
}

/** On a phone the grid is too small: one pair at a time, the same rules and the same save. */
function PhoneEntry({ organizationId, skiers, doneHref }: Props) {
  const [row, setRow] = useState<SkiRow>(() => blankSkiRow(newKey()));
  const say = useSay();
  const [added, setAdded] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const problems = isBlankSki(row) ? {} : skiRowProblems(row, skiers);
  const set = (f: SkiGridField, v: string) => setRow((r) => ({ ...r, [f]: v }));
  const classic = row.technique === "Classic";

  async function save() {
    setMessage(null);
    if (isBlankSki(row)) return;
    setSaving(true);
    try {
      const res = await saveSkiRows(organizationId, [row]);
      const r = res.results[0];
      if (res.error || !r?.ok) {
        setMessage(res.error ?? r?.message ?? "Not saved.");
        return;
      }
      setAdded((a) => [`${row.skier}: ${row.name.trim() || defaultSkiName(row)}`, ...a]);
      // The next pair is often the same skier's.
      setRow({ ...blankSkiRow(newKey()), skier: row.skier });
    } catch {
      setMessage("Could not reach the server. Try Save again.");
    } finally {
      setSaving(false);
    }
  }

  const input = (f: SkiGridField, extra: Record<string, unknown> = {}) => (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {say(SKI_FIELD_LABELS[f])}
      <input
        value={row[f]}
        onChange={(e) => set(f, e.target.value)}
        autoComplete="off"
        className={`min-h-11 w-full rounded-lg border bg-surface px-3 text-base ${problems[f] ? "border-danger" : "border-line"}`}
        aria-invalid={problems[f] ? true : undefined}
        {...extra}
      />
      {problems[f] && <span className="font-normal text-danger">{say(problems[f])}</span>}
    </label>
  );

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">One pair at a time. On a tablet or a computer, this screen is a spreadsheet you can paste into.</p>
      {added.length > 0 && (
        <p role="status" className="rounded-lg border border-accent bg-tile p-3 text-sm">
          <strong>Added {added.length}</strong>: {added.join(", ")}.
        </p>
      )}
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
        <label className="flex flex-col gap-1 text-sm font-medium">
          {say("Skier")}
          <select value={row.skier} onChange={(e) => set("skier", e.target.value)} className={textBox}>
            <option value="">Choose…</option>
            {skiers.map((k) => (
              <option key={k.id} value={k.name}>
                {k.name}
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Classic or skate</legend>
          <div className="grid grid-cols-2 gap-2">
            {["Skate", "Classic"].map((v) => (
              <label
                key={v}
                className="flex min-h-11 items-center justify-center rounded-lg border border-line px-2 text-sm font-semibold has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-on-accent"
              >
                <input
                  type="radio"
                  name="phone-ski-technique"
                  checked={row.technique === v}
                  onChange={() => setRow((r) => ({ ...r, technique: v, category: v === "Skate" ? "" : r.category }))}
                  className="sr-only"
                />
                {v}
              </label>
            ))}
          </div>
        </fieldset>
        {classic && (
          <label className="flex flex-col gap-1 text-sm font-medium">
            Grip type
            <select
              value={readCategory(row.category) ? row.category : ""}
              onChange={(e) => set("category", e.target.value)}
              className={textBox}
            >
              <option value="">Not set</option>
              {CATEGORY_CHOICES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        )}
        {input("brand", { list: "skig-phone-brands" })}
        <datalist id="skig-phone-brands">
          {SKI_BRANDS.map((b) => (
            <option key={b} value={b} />
          ))}
        </datalist>
        {input("model")}
        {input("name", { placeholder: isBlankSki(row) ? "" : defaultSkiName(row) })}
        {input("length", { inputMode: "numeric" })}
        {input("notes")}
        <button type="button" onClick={save} disabled={saving || isBlankSki(row) || Object.keys(problems).length > 0} className={btn}>
          {saving ? "Saving…" : "Save and add another"}
        </button>
        {message && (
          <p role="alert" className="text-sm text-danger">
            Not saved yet. {say(message)}
          </p>
        )}
      </div>
      <Link href={doneHref} className="inline-flex min-h-11 items-center self-start text-sm text-link underline">
        Done
      </Link>
    </div>
  );
}
