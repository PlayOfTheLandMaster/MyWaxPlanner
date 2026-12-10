// Quick entry's Skiers grid: what one row may contain, how a pasted block or a
// CSV file becomes rows, and how a skier with a name already taken is named.
// Pure, so the grid, the phone form, the save and the tests share one set of
// rules (the owner's request of 10 December 2026, Part 2).

import { MEMBER_ROLES, MEMBER_ROLE_LABELS, looksLikeEmail, type MemberRole } from "@/lib/organizations/vocab";

export const GRID_FIELDS = ["first", "last", "group", "role", "email", "phone", "consent", "technique", "notes"] as const;
export type GridField = (typeof GRID_FIELDS)[number];

/** One row as typed: every cell is text, the consent tick included ("yes"), so a paste can fill it. */
export type SkierRow = Record<GridField, string> & {
  key: string;
  /** For a name already on the account: use that skier, or add a new one. Unset until chosen. */
  existing?: "use" | "new";
};

export const FIELD_LABELS: Record<GridField, string> = {
  first: "First name",
  last: "Last name",
  group: "Group",
  role: "Role",
  email: "Email",
  phone: "Phone",
  consent: "Feedback OK",
  technique: "Classic or skate",
  notes: "Notes",
};

/** Header words a pasted or imported first line may use for each column. */
const HEADERS: Record<GridField, string[]> = {
  first: ["first name", "first", "firstname", "given name", "forename"],
  last: ["last name", "last", "lastname", "surname", "family name"],
  group: ["group", "group label", "category", "age group", "class"],
  role: ["role"],
  email: ["email", "e-mail", "email address", "contact email"],
  phone: ["phone", "phone number", "mobile", "cell", "telephone", "contact phone"],
  consent: ["feedback ok", "feedback", "consent", "feedback consent"],
  technique: ["classic or skate", "technique", "ski type", "style"],
  notes: ["notes", "note", "comments"],
};

export function blankRow(key: string): SkierRow {
  return { key, first: "", last: "", group: "", role: "", email: "", phone: "", consent: "", technique: "", notes: "" };
}

export const isBlank = (r: SkierRow) => GRID_FIELDS.every((f) => !r[f].trim());

const YES = ["yes", "y", "x", "true", "1", "✓", "✔", "ok"];
const NO = ["no", "n", "false", "0", ""];

/** A tick read from text: true, false, or null when it cannot be read. */
export function readTick(v: string): boolean | null {
  const t = v.trim().toLowerCase();
  if (YES.includes(t)) return true;
  if (NO.includes(t)) return false;
  return null;
}

/** "Athlete", "coach", "Parent" … → the key; "" → null; anything else → undefined (a problem). */
export function readRole(v: string): MemberRole | null | undefined {
  const t = v.trim().toLowerCase();
  if (!t) return null;
  if (t === "parent") return "parent";
  return MEMBER_ROLES.find((r) => r === t || MEMBER_ROLE_LABELS[r].toLowerCase() === t);
}

/** "Classic", "skate", "C", "S" → the key; "" → null; anything else → undefined (a problem). */
export function readTechnique(v: string): "classic" | "skate" | null | undefined {
  const t = v.trim().toLowerCase();
  if (!t) return null;
  if (t === "classic" || t === "c" || t === "cl") return "classic";
  if (t === "skate" || t === "s" || t === "sk" || t === "skating") return "skate";
  return undefined;
}

const PHONE = /^[+()0-9 .\-\/]{5,40}$/;

/** What is wrong with a row, by column; empty when it can be saved. A blank row has no problems (it is skipped). */
export function rowProblems(r: SkierRow): Partial<Record<GridField, string>> {
  if (isBlank(r)) return {};
  const out: Partial<Record<GridField, string>> = {};
  if (!r.first.trim()) out.first = "Add a first name.";
  else if (r.first.trim().length > 40) out.first = "Keep it under 40 characters.";
  if (!/\p{L}/u.test(r.last)) out.last = "Add a last name (an initial will do).";
  else if (r.last.trim().length > 60) out.last = "Keep it under 60 characters.";
  if (r.group.trim().length > 40) out.group = "Keep it under 40 characters.";
  if (readRole(r.role) === undefined) out.role = "Athlete, Coach, Parent contact or Other.";
  if (r.email.trim() && !looksLikeEmail(r.email.trim())) out.email = "This does not look like an email address.";
  if (r.phone.trim() && !PHONE.test(r.phone.trim())) out.phone = "Digits, spaces and + ( ) - only.";
  if (readTick(r.consent) === null) out.consent = "Yes or no.";
  if (readTechnique(r.technique) === undefined) out.technique = "Classic or Skate.";
  if (r.notes.trim().length > 500) out.notes = "Keep it under 500 characters.";
  return out;
}

const initialOf = (last: string) => last.match(/\p{L}/u)?.[0]?.toUpperCase() ?? "";

/** The name every screen shows: "Anna S.", as Account's Add a skier makes it. */
export const shownName = (first: string, last: string) => `${first.trim().replace(/\s+/g, " ")} ${initialOf(last)}.`;

/** The same, lower-cased, for comparing ("anna s."). */
export const nameKey = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

/**
 * A name nobody on the account has, for "Add a new one" beside a skier of the
 * same name: more of the last name first ("Anna Sm.", "Anna Smi."), then the
 * whole of it, then a number. Names are unique per account in the database.
 */
export function uniqueName(first: string, last: string, taken: Set<string>): string {
  const f = first.trim().replace(/\s+/g, " ");
  const l = last.trim().replace(/\s+/g, " ").replace(/\.$/, "");
  const tries = [shownName(f, l)];
  const letters = [...l];
  for (let k = 2; k < letters.length; k++) tries.push(`${f} ${letters.slice(0, k).join("")}.`);
  if (letters.length > 1) tries.push(`${f} ${l}`);
  for (const t of tries) if (!taken.has(nameKey(t))) return t;
  for (let n = 2; ; n++) {
    const t = `${shownName(f, l)} (${n})`;
    if (!taken.has(nameKey(t))) return t;
  }
}

/** Splits one line of a CSV file, quotes and doubled quotes included. */
export function csvCells(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === "," || c === ";") {
      out.push(cur);
      cur = "";
    } else cur += c;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

/**
 * Text pasted from Excel, Numbers or Google Sheets (tab-separated), or a CSV
 * file, as a table of cells. Quoted cells with line breaks inside are kept
 * whole for a CSV; a spreadsheet's paste has none.
 */
export function parseTable(text: string): string[][] {
  const clean = text.replace(/^﻿/, "").replace(/\r\n?/g, "\n").replace(/\n+$/, "");
  if (!clean) return [];
  const tabbed = clean.includes("\t");
  if (tabbed) return clean.split("\n").map((l) => l.split("\t").map((c) => c.trim()));
  // A CSV: join lines that sit inside an open quote.
  const lines: string[] = [];
  let buf = "";
  for (const l of clean.split("\n")) {
    buf = buf ? `${buf}\n${l}` : l;
    if ((buf.match(/"/g)?.length ?? 0) % 2 === 0) {
      lines.push(buf);
      buf = "";
    }
  }
  if (buf) lines.push(buf);
  return lines.map(csvCells);
}

/** The columns a header line names, or null when the line is not a header. */
export function headerColumns(cells: string[]): (GridField | null)[] | null {
  const cols = cells.map((c) => {
    const t = c.trim().toLowerCase().replace(/[*:]$/, "");
    return GRID_FIELDS.find((f) => HEADERS[f].includes(t)) ?? null;
  });
  // A header names at least the first name, or two columns at all.
  return cols.includes("first") || cols.filter(Boolean).length >= 2 ? cols : null;
}

/** A full name in one cell ("Anna Smith") when no last-name column was given. */
function splitFull(full: string): { first: string; last: string } {
  const parts = full.trim().split(/\s+/);
  return parts.length > 1 ? { first: parts.slice(0, -1).join(" "), last: parts[parts.length - 1] } : { first: full.trim(), last: "" };
}

/**
 * Puts a table of cells into the rows, starting at a row and a column (where
 * the paste landed), adding rows as needed. With a header line, each column
 * goes where its header says, whatever the starting column. Never drops a
 * cell silently: cells past the last column are joined into Notes.
 */
export function placeTable(
  rows: SkierRow[],
  table: string[][],
  at: { row: number; field: GridField },
  newKey: () => string,
): SkierRow[] {
  if (table.length === 0) return rows;
  const header = headerColumns(table[0]);
  const body = header ? table.slice(1) : table;
  const start = header ? Math.max(0, firstBlankFrom(rows, at.row)) : at.row;
  const out = rows.map((r) => ({ ...r }));
  const firstCol = GRID_FIELDS.indexOf(at.field);
  body.forEach((cells, i) => {
    const ri = start + i;
    while (out.length <= ri) out.push(blankRow(newKey()));
    const row = out[ri];
    const extra: string[] = [];
    cells.forEach((cell, j) => {
      const field = header ? header[j] : GRID_FIELDS[firstCol + j];
      if (!field) {
        if (cell) extra.push(cell);
        return;
      }
      row[field] = cell;
    });
    if (extra.length) row.notes = [row.notes, ...extra].filter(Boolean).join(" · ");
    // "Anna Smith" in First name and nothing given for Last name: split it.
    const lastGiven = header ? header.includes("last") : firstCol + cells.length > GRID_FIELDS.indexOf("last");
    if (!lastGiven && !row.last && /\s/.test(row.first.trim())) Object.assign(row, splitFull(row.first));
    delete row.existing;
  });
  return out;
}

/** The first blank row at or after `from` (a header paste fills from there), or the end. */
function firstBlankFrom(rows: SkierRow[], from: number): number {
  for (let i = from; i < rows.length; i++) if (isBlank(rows[i])) return i;
  return rows.length;
}

/** Rows needing a choice: a name already on the account, or earlier in the grid. Keyed by row key, naming whom it matches. */
export function duplicates(rows: SkierRow[], existing: string[]): Map<string, string> {
  const seen = new Map(existing.map((n) => [nameKey(n), n]));
  const out = new Map<string, string>();
  for (const r of rows) {
    if (isBlank(r) || !r.first.trim() || !/\p{L}/u.test(r.last)) continue;
    const name = shownName(r.first, r.last);
    const hit = seen.get(nameKey(name));
    if (hit) out.set(r.key, hit);
    else seen.set(nameKey(name), name);
  }
  return out;
}
