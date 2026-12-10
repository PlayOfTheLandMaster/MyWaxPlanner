"use client";

import { useEffect, useMemo, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { useIsClient } from "@/components/use-is-client";
import { MEMBER_ROLES, MEMBER_ROLE_LABELS } from "@/lib/organizations/vocab";
import {
  FIELD_LABELS,
  GRID_FIELDS,
  blankRow,
  duplicates,
  isBlank,
  parseTable,
  placeTable,
  readTick,
  rowProblems,
  type GridField,
  type SkierRow,
} from "@/lib/skiers/rows";
import { saveSkierRows, type RowResult } from "@/app/(app)/account/organizations/grid-actions";

// Quick entry's Skiers grid (the owner's request, Part 2). A table of real text
// boxes rather than a grid library: RevoGrid was tried first and, in testing,
// typed a whole row into one cell on Tab and pasted a block as one row. Real
// boxes keep the iPad's own keyboard, paste and suggestions, and the
// spreadsheet keys (Tab, Enter, the arrows) are added here.

type Props = {
  organizationId: string | null;
  organizationName: string | null;
  /** Names already on the account, for the "use that skier or add a new one" choice. */
  existingNames: string[];
  /** Group labels used in the organization, offered as you type. */
  groups: string[];
  doneHref: string;
};

const START_ROWS = 8;
const WIDTHS: Record<GridField, string> = {
  first: "w-36",
  last: "w-36",
  group: "w-24",
  role: "w-36",
  email: "w-52",
  phone: "w-36",
  consent: "w-24",
  technique: "w-32",
  notes: "w-52",
};

let counter = 0;
const newKey = () => `r${Date.now().toString(36)}${(counter++).toString(36)}`;
const freshRows = (n: number) => Array.from({ length: n }, () => blankRow(newKey()));
const draftKey = (org: string | null) => `wax.skierGrid:${org ?? "account"}`;

function readDraft(org: string | null): SkierRow[] | null {
  try {
    const raw = localStorage.getItem(draftKey(org));
    const rows = raw ? (JSON.parse(raw) as SkierRow[]) : null;
    return Array.isArray(rows) && rows.some((r) => !isBlank(r)) ? rows : null;
  } catch {
    return null;
  }
}

export function SkierGrid(props: Props) {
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

function Grid({ organizationId, organizationName, existingNames, groups, doneHref }: Props) {
  const [restored] = useState(() => readDraft(organizationId) !== null);
  const [rows, setRows] = useState<SkierRow[]>(() => readDraft(organizationId) ?? freshRows(START_ROWS));
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [server, setServer] = useState<Map<string, RowResult>>(new Map());
  const [summary, setSummary] = useState<{ saved: number; attention: number; error?: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [last, setLast] = useState<{ key: string; field: GridField } | null>(null);
  const focusNext = useRef<{ row: number; col: number } | null>(null);
  const table = useRef<HTMLTableElement>(null);
  const cellAt = (row: number, col: number) => table.current?.querySelector<HTMLInputElement>(`[data-r="${row}"][data-c="${col}"]`) ?? null;

  // Kept on the device as typed, so a slip of the back button loses nothing.
  useEffect(() => {
    try {
      if (rows.some((r) => !isBlank(r))) localStorage.setItem(draftKey(organizationId), JSON.stringify(rows));
      else localStorage.removeItem(draftKey(organizationId));
    } catch {
      /* private mode: the grid still works, it is only not kept */
    }
  }, [rows, organizationId]);

  // A move that needed a new row first: focus once it is drawn.
  useEffect(() => {
    if (!focusNext.current) return;
    const { row, col } = focusNext.current;
    focusNext.current = null;
    cellAt(row, col)?.focus();
  });

  const dupes = useMemo(() => duplicates(rows, existingNames), [rows, existingNames]);
  const filled = rows.filter((r) => !isBlank(r));
  const attention = filled.filter(
    (r) => Object.keys(rowProblems(r)).length > 0 || (dupes.has(r.key) && !r.existing) || server.get(r.key)?.ok === false,
  ).length;

  function update(key: string, field: GridField, value: string) {
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, [field]: value, ...(field === "first" || field === "last" ? { existing: undefined } : {}) } : r)));
    setServer((m) => {
      if (!m.has(key)) return m;
      const next = new Map(m);
      next.delete(key);
      return next;
    });
  }

  function move(row: number, col: number) {
    if (row < 0 || col < 0 || col >= GRID_FIELDS.length) return;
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
    const text = el.type !== "checkbox";
    const atStart = !text || (el.selectionStart === 0 && el.selectionEnd === 0);
    const atEnd = !text || el.selectionStart === el.value.length;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      move(row + 1, col);
    } else if (e.key === "Enter" && e.shiftKey) {
      e.preventDefault();
      move(row - 1, col);
    } else if (e.key === "ArrowDown" && !el.list) {
      e.preventDefault();
      move(row + 1, col);
    } else if (e.key === "ArrowUp" && !el.list) {
      e.preventDefault();
      move(row - 1, col);
    } else if (e.key === "ArrowLeft" && atStart) {
      e.preventDefault();
      move(row, col - 1);
    } else if (e.key === "ArrowRight" && atEnd) {
      e.preventDefault();
      move(row, col + 1);
    }
  }

  /** A block from a spreadsheet: tabs or line breaks. A single word pastes as usual. */
  function onPaste(e: ClipboardEvent<HTMLInputElement>, row: number, field: GridField) {
    const text = e.clipboardData.getData("text/plain");
    if (!/[\t\n]/.test(text.replace(/\n+$/, ""))) return;
    e.preventDefault();
    setRows((rs) => placeTable(rs, parseTable(text), { row, field }, newKey));
    setServer(new Map());
  }

  async function importFile(file: File) {
    const text = await file.text();
    const at = rows.findIndex(isBlank);
    setRows((rs) => placeTable(rs, parseTable(text), { row: at < 0 ? rs.length : at, field: "first" }, newKey));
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
      const sent = rows.filter((r) => !isBlank(r));
      const res = await saveSkierRows(organizationId, sent);
      if (res.error) {
        setSummary({ saved: 0, attention: sent.length, error: res.error });
        return;
      }
      const byKey = new Map(res.results.map((r) => [r.key, r]));
      const kept = rows.filter((r) => !isBlank(r) && byKey.get(r.key)?.ok !== true);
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
        Type, or copy rows from Excel, Numbers or Google Sheets and paste into a box: they fill across and down from there. A first line of
        headings (First name, Last name, Email…) is matched by name. Tab moves right, Enter moves down.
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
        <button
          type="button"
          onClick={() => setRows((rs) => [...rs, ...freshRows(5)])}
          className="min-h-11 rounded-lg border border-line bg-surface px-4 text-sm font-semibold active:bg-tile"
        >
          + 5 rows
        </button>
        <button
          type="button"
          disabled={ticked.size === 0 || !last}
          onClick={copyToTicked}
          className="min-h-11 rounded-lg border border-line bg-surface px-4 text-sm font-semibold active:bg-tile disabled:opacity-50"
        >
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

      <div className="relative left-1/2 w-[min(80rem,calc(100vw-2rem))] -translate-x-1/2 overflow-x-auto rounded-2xl border border-line bg-surface">
        <table ref={table} onKeyDown={onKeyDown} className="w-max border-collapse text-sm">
          <thead>
            <tr className="border-b border-line bg-tile text-left">
              <th className="sticky left-0 z-[1] w-16 bg-tile px-2 py-2">
                <span className="sr-only">Tick</span>
              </th>
              {GRID_FIELDS.map((f) => (
                <th key={f} className={`${WIDTHS[f]} px-1 py-2 font-semibold`}>
                  {FIELD_LABELS[f]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => {
              const problems = rowProblems(r);
              const dupe = dupes.get(r.key);
              const said = server.get(r.key);
              const lines = [...new Set(Object.values(problems))];
              if (said && !said.ok && said.message && !said.duplicateOf) lines.push(said.message);
              const needsChoice = Boolean(dupe) && !isBlank(r);
              return (
                <RowView
                  key={r.key}
                  row={r}
                  index={ri}
                  problems={problems}
                  messages={lines}
                  duplicateOf={needsChoice ? dupe! : null}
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
                  onChoose={(choice) => setRows((rs) => rs.map((x) => (x.key === r.key ? { ...x, existing: choice } : x)))}
                  onFocusCell={(field) => setLast({ key: r.key, field })}
                  onPaste={onPaste}
                />
              );
            })}
          </tbody>
        </table>
        <datalist id="grid-roles">
          {MEMBER_ROLES.map((m) => (
            <option key={m} value={MEMBER_ROLE_LABELS[m]} />
          ))}
        </datalist>
        <datalist id="grid-techniques">
          <option value="Classic" />
          <option value="Skate" />
        </datalist>
        <datalist id="grid-groups">
          {groups.map((g) => (
            <option key={g} value={g} />
          ))}
        </datalist>
      </div>

      {summary && (
        <p role="status" className={`rounded-lg border p-3 text-sm ${summary.error ? "border-danger text-danger" : "border-accent bg-tile"}`}>
          {summary.error ?? (
            <>
              <strong>
                {summary.saved} saved{summary.attention > 0 ? `, ${summary.attention} need${summary.attention === 1 ? "s" : ""} attention` : ""}.
              </strong>{" "}
              {summary.attention > 0 ? `${summary.attention === 1 ? "It is" : "They are"} still in the grid, with what is wrong underneath.` : organizationName ? `They are in ${organizationName}.` : ""}
            </>
          )}
        </p>
      )}

      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-[5] -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-page px-4 py-3">
        <button
          type="button"
          onClick={save}
          disabled={saving || filled.length === 0}
          className="min-h-11 rounded-lg bg-accent px-5 font-semibold text-on-accent active:opacity-70 disabled:opacity-50"
        >
          {saving ? "Saving…" : `Save ${filled.length} ${filled.length === 1 ? "skier" : "skiers"}`}
        </button>
        <span className="text-sm text-muted">{attention > 0 ? `${attention} need${attention === 1 ? "s" : ""} attention` : filled.length > 0 ? "All ready" : ""}</span>
        <Link href={doneHref} className="ml-auto inline-flex min-h-11 items-center text-sm text-link underline">
          Done
        </Link>
      </div>
    </div>
  );
}

function RowView({
  row,
  index,
  problems,
  messages,
  duplicateOf,
  ticked,
  onTick,
  onChange,
  onChoose,
  onFocusCell,
  onPaste,
}: {
  row: SkierRow;
  index: number;
  problems: Partial<Record<GridField, string>>;
  messages: string[];
  duplicateOf: string | null;
  ticked: boolean;
  onTick: (on: boolean) => void;
  onChange: (key: string, field: GridField, value: string) => void;
  onChoose: (choice: "use" | "new") => void;
  onFocusCell: (field: GridField) => void;
  onPaste: (e: ClipboardEvent<HTMLInputElement>, row: number, field: GridField) => void;
}) {
  const flagged = messages.length > 0 || (duplicateOf && !row.existing);
  return (
    <>
      <tr className={`border-b border-line ${flagged ? "bg-tile" : ""}`}>
        <td className="sticky left-0 z-[1] bg-inherit px-2">
          <label className="flex min-h-11 items-center gap-2 bg-surface">
            <input type="checkbox" checked={ticked} onChange={(e) => onTick(e.target.checked)} className="size-5" aria-label={`Tick row ${index + 1}`} />
            <span className="text-xs text-muted">{index + 1}</span>
          </label>
        </td>
        {GRID_FIELDS.map((f, ci) => {
          const bad = problems[f];
          const common = {
            "data-r": index,
            "data-c": ci,
            "aria-label": `${FIELD_LABELS[f]}, row ${index + 1}`,
            "aria-invalid": bad ? true : undefined,
            onFocus: () => onFocusCell(f),
          };
          if (f === "consent") {
            return (
              <td key={f} className="border-l border-line px-1 text-center">
                <input
                  {...common}
                  type="checkbox"
                  checked={readTick(row.consent) === true}
                  onChange={(e) => onChange(row.key, f, e.target.checked ? "yes" : "")}
                  className={`size-5 ${bad ? "outline-2 outline-danger" : ""}`}
                />
              </td>
            );
          }
          return (
            <td key={f} className="p-0.5">
              <input
                {...common}
                value={row[f]}
                onChange={(e) => onChange(row.key, f, e.target.value)}
                onPaste={(e) => onPaste(e, index, f)}
                list={f === "role" ? "grid-roles" : f === "technique" ? "grid-techniques" : f === "group" ? "grid-groups" : undefined}
                type={f === "email" ? "email" : f === "phone" ? "tel" : "text"}
                autoComplete="off"
                autoCapitalize={f === "email" ? "none" : "words"}
                className={`${WIDTHS[f]} min-h-11 rounded-md border bg-surface px-2 text-base ${bad ? "border-danger outline-2 outline-danger" : "border-transparent focus:border-accent"}`}
              />
            </td>
          );
        })}
      </tr>
      {(messages.length > 0 || duplicateOf) && (
        <tr className="border-b border-line bg-tile">
          <td />
          <td colSpan={GRID_FIELDS.length} className="px-2 pb-2 text-sm">
            {messages.length > 0 && <p className="text-danger">{messages.join(" ")}</p>}
            {duplicateOf && (
              <fieldset className="flex flex-wrap items-center gap-2">
                <legend className="mb-1 font-medium">
                  {duplicateOf} is already on your account{row.existing ? "" : ". Which is it?"}
                </legend>
                {(
                  [
                    ["use", `Same person: use ${duplicateOf}`],
                    ["new", "Someone else: add a new skier"],
                  ] as const
                ).map(([v, l]) => (
                  <label
                    key={v}
                    className="flex min-h-11 items-center rounded-lg border border-line bg-surface px-3 font-semibold has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-on-accent"
                  >
                    <input type="radio" name={`dup-${row.key}`} value={v} checked={row.existing === v} onChange={() => onChoose(v)} className="sr-only" />
                    {l}
                  </label>
                ))}
              </fieldset>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

/** On a phone the grid is too small: one skier at a time, the same rules and the same save. */
function PhoneEntry({ organizationId, organizationName, existingNames, groups, doneHref }: Props) {
  const [row, setRow] = useState<SkierRow>(() => blankRow(newKey()));
  const [added, setAdded] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [names, setNames] = useState(existingNames);
  const dupe = duplicates([row], names).get(row.key);
  const problems = rowProblems(row);
  const set = (f: GridField, v: string) => setRow((r) => ({ ...r, [f]: v, ...(f === "first" || f === "last" ? { existing: undefined } : {}) }));
  const field = "min-h-11 w-full rounded-lg border bg-surface px-3 text-base";

  async function save() {
    setMessage(null);
    if (isBlank(row)) return;
    setSaving(true);
    try {
      const res = await saveSkierRows(organizationId, [row]);
      const r = res.results[0];
      if (res.error || !r?.ok) {
        setMessage(res.error ?? r?.message ?? "Not saved.");
        return;
      }
      const name = `${row.first.trim()} ${row.last.trim()}`;
      setAdded((a) => [name, ...a]);
      setNames((n) => [...n, `${row.first.trim()} ${row.last.trim()[0]?.toUpperCase()}.`]);
      setRow({ ...blankRow(newKey()), group: row.group, role: row.role });
    } catch {
      setMessage("Could not reach the server. Try Save again.");
    } finally {
      setSaving(false);
    }
  }

  const input = (f: GridField, extra: Record<string, unknown> = {}) => (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {FIELD_LABELS[f]}
      <input
        value={row[f]}
        onChange={(e) => set(f, e.target.value)}
        autoComplete="off"
        className={`${field} ${problems[f] ? "border-danger" : "border-line"}`}
        aria-invalid={problems[f] ? true : undefined}
        {...extra}
      />
      {problems[f] && <span className="font-normal text-danger">{problems[f]}</span>}
    </label>
  );

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">One skier at a time. On a tablet or a computer, this screen is a spreadsheet you can paste into.</p>
      {added.length > 0 && (
        <p role="status" className="rounded-lg border border-accent bg-tile p-3 text-sm">
          <strong>Added {added.length}</strong>
          {organizationName ? ` to ${organizationName}` : ""}: {added.join(", ")}.
        </p>
      )}
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
        <div className="grid grid-cols-2 gap-2">
          {input("first")}
          {input("last")}
        </div>
        {organizationId && (
          <div className="grid grid-cols-2 gap-2">
            {input("group", { list: "phone-groups" })}
            <label className="flex flex-col gap-1 text-sm font-medium">
              Role
              <select value={row.role} onChange={(e) => set("role", e.target.value)} className={`${field} border-line`}>
                <option value="">Not set</option>
                {MEMBER_ROLES.map((m) => (
                  <option key={m} value={MEMBER_ROLE_LABELS[m]}>
                    {MEMBER_ROLE_LABELS[m]}
                  </option>
                ))}
              </select>
            </label>
            <datalist id="phone-groups">
              {groups.map((g) => (
                <option key={g} value={g} />
              ))}
            </datalist>
          </div>
        )}
        {input("email", { type: "email", autoCapitalize: "none" })}
        {input("phone", { type: "tel" })}
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Classic or skate</legend>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ["", "Not set"],
                ["Classic", "Classic"],
                ["Skate", "Skate"],
              ] as const
            ).map(([v, l]) => (
              <label
                key={l}
                className="flex min-h-11 items-center justify-center rounded-lg border border-line px-2 text-sm font-semibold has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-on-accent"
              >
                <input type="radio" name="phone-technique" checked={row.technique === v} onChange={() => set("technique", v)} className="sr-only" />
                {l}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" checked={readTick(row.consent) === true} onChange={(e) => set("consent", e.target.checked ? "yes" : "")} className="size-5" />
          May be asked for feedback by link
        </label>
        {input("notes")}
        {dupe && (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium">{dupe} is already on your account. Which is it?</legend>
            {(
              [
                ["use", `Same person: use ${dupe}`],
                ["new", "Someone else: add a new skier"],
              ] as const
            ).map(([v, l]) => (
              <label
                key={v}
                className="flex min-h-11 items-center rounded-lg border border-line px-3 text-sm font-semibold has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-on-accent"
              >
                <input type="radio" name="phone-dup" checked={row.existing === v} onChange={() => setRow((r) => ({ ...r, existing: v }))} className="sr-only" />
                {l}
              </label>
            ))}
          </fieldset>
        )}
        <button
          type="button"
          onClick={save}
          disabled={saving || isBlank(row) || Object.keys(problems).length > 0 || Boolean(dupe && !row.existing)}
          className="min-h-11 rounded-lg bg-accent px-4 font-semibold text-on-accent active:opacity-70 disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save and add another"}
        </button>
        {message && (
          <p role="alert" className="text-sm text-danger">
            Not saved yet. {message}
          </p>
        )}
      </div>
      <Link href={doneHref} className="inline-flex min-h-11 items-center self-start text-sm text-link underline">
        Done
      </Link>
    </div>
  );
}
