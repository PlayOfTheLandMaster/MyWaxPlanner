// Quick entry's Skis grid (the UX plan's layout 3, part 3): a row per pair for
// a team, pasted from a spreadsheet or typed. Pure, so the grid, the phone
// form, the save and the tests share one set of rules. What a pair may be is
// still `readSki`'s: `skiForm` hands it a row as a form would.

import { nameKey, readTechnique } from "@/lib/skiers/rows";
import { SKI_BRANDS, SKI_CATEGORY_LABELS, type SkiCategory } from "@/lib/skis/input";

export const SKI_GRID_FIELDS = ["skier", "name", "technique", "category", "brand", "model", "length", "notes"] as const;
export type SkiGridField = (typeof SKI_GRID_FIELDS)[number];

/** One row as typed: every cell is text, so a paste can fill it. */
export type SkiRow = Record<SkiGridField, string> & { key: string };

/** A skier the grid can name: the organization's members. */
export type GridSkier = { id: string; name: string; first_name?: string | null; last_name?: string | null };

export const SKI_FIELD_LABELS: Record<SkiGridField, string> = {
  skier: "Skier",
  name: "Name of the pair",
  technique: "Classic or skate",
  category: "Grip type",
  brand: "Maker",
  model: "Model",
  length: "Length cm",
  notes: "Notes",
};

/** Header words a pasted or imported first line may use for each column. */
const HEADERS: Record<SkiGridField, string[]> = {
  skier: ["skier", "customer", "customer name", "athlete", "name", "name of skier", "skier name", "who", "owner"],
  name: ["name of the pair", "pair", "pair name", "ski name", "skis", "ski"],
  technique: ["classic or skate", "technique", "style", "ski type"],
  category: ["grip type", "grip", "type", "kick", "base type"],
  brand: ["maker", "brand", "make", "manufacturer"],
  model: ["model"],
  length: ["length cm", "length", "length (cm)", "cm", "size"],
  notes: ["notes", "note", "comments"],
};

/** The grip type words a cell may use. Fishscale is left out on purpose: it is not one of the four. */
const CATEGORY_WORDS: Record<SkiCategory, string[]> = {
  waxable: ["waxable", "wax", "grip wax", "kick wax", "waxable (grip wax)", "w"],
  skin: ["skin", "skins", "mohair"],
  zero: ["zero", "zeros"],
  hairies: ["hairies", "hairy", "crown", "hairies / crown", "hairies/crown"],
};

export function blankSkiRow(key: string): SkiRow {
  return { key, skier: "", name: "", technique: "", category: "", brand: "", model: "", length: "", notes: "" };
}

export const isBlankSki = (r: SkiRow) => SKI_GRID_FIELDS.every((f) => !r[f].trim());

/** "Skin", "waxable", "zero" … → the key; "" → null; anything else → undefined (a problem). */
export function readCategory(v: string): SkiCategory | null | undefined {
  const t = v.trim().toLowerCase();
  if (!t) return null;
  return (Object.keys(CATEGORY_WORDS) as SkiCategory[]).find((c) => CATEGORY_WORDS[c].includes(t));
}

/** The grip types as the grid's suggestions offer them ("Skin", not "skin"). */
export const CATEGORY_CHOICES = (Object.keys(SKI_CATEGORY_LABELS) as SkiCategory[]).map((c) => SKI_CATEGORY_LABELS[c]);

/** A maker as the pull-down spells it ("fischer" → "Fischer", "kastle" → "Kästle"); anything else as typed. */
export function readBrand(v: string): string {
  const t = v.trim();
  const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return SKI_BRANDS.find((b) => plain(b) === plain(t)) ?? t;
}

/**
 * Which skier a cell names: the shown name ("Anna S."), the whole name
 * ("Anna Smith"), or a first name nobody else in the team has. "" → null;
 * not found, or more than one → undefined.
 */
export function matchSkier(v: string, skiers: GridSkier[]): string | null | undefined {
  const t = nameKey(v);
  if (!t) return null;
  const exact = skiers.find((k) => nameKey(k.name) === t);
  if (exact) return exact.id;
  const whole = skiers.filter((k) => k.first_name && nameKey(`${k.first_name} ${k.last_name ?? ""}`) === t);
  if (whole.length === 1) return whole[0].id;
  const first = skiers.filter((k) => nameKey(k.first_name ?? k.name.split(" ")[0]) === t);
  return first.length === 1 ? first[0].id : undefined;
}

/** A pair left unnamed is called by its maker and kind ("Fischer skate"), as most teams would. */
export function defaultSkiName(r: SkiRow): string {
  const tech = readTechnique(r.technique);
  const cat = tech === "classic" ? readCategory(r.category) : null;
  const kind = tech === "skate" ? "skate" : cat === "skin" ? "skin" : cat === "zero" ? "zero" : tech === "classic" ? "classic" : "";
  return [readBrand(r.brand), kind].filter(Boolean).join(" ");
}

/** What is wrong with a row, by column; empty when it can be saved. A blank row has no problems (it is skipped). */
export function skiRowProblems(r: SkiRow, skiers: GridSkier[]): Partial<Record<SkiGridField, string>> {
  if (isBlankSki(r)) return {};
  const out: Partial<Record<SkiGridField, string>> = {};
  const who = matchSkier(r.skier, skiers);
  if (who === null) out.skier = "Whose skis? Type a skier's name.";
  else if (who === undefined) out.skier = "Not a skier in this organization.";
  const tech = readTechnique(r.technique);
  if (!tech) out.technique = "Classic or Skate.";
  const cat = readCategory(r.category);
  if (cat === undefined) out.category = "Waxable, Skin, Zero or Hairies.";
  else if (cat && tech === "skate") out.category = "Skate skis have no grip type.";
  if (!r.brand.trim()) out.brand = "Add the maker, such as Fischer.";
  else if (r.brand.trim().length > 60) out.brand = "Keep it under 60 characters.";
  if (r.name.trim().length > 60) out.name = "Keep it under 60 characters.";
  if (r.model.trim().length > 80) out.model = "Keep it under 80 characters.";
  if (r.length.trim()) {
    const n = Number(r.length.trim().replace(",", "."));
    if (!Number.isFinite(n) || Math.round(n) < 50 || Math.round(n) > 250) out.length = "Centimetres, 50 to 250.";
  }
  if (r.notes.trim().length > 500) out.notes = "Keep it under 500 characters.";
  return out;
}

/** The row as the ski form would send it, for `readSki` to decide. */
export function skiForm(r: SkiRow, skierId: string): FormData {
  const f = new FormData();
  f.set("skier_id", skierId);
  f.set("name", r.name.trim() || defaultSkiName(r));
  f.set("technique", readTechnique(r.technique) ?? "");
  f.set("category", readCategory(r.category) ?? "");
  f.set("brand", readBrand(r.brand));
  f.set("model", r.model);
  f.set("length_cm", r.length);
  f.set("notes", r.notes);
  return f;
}

/** The columns a header line names, or null when the line is not a header. */
export function skiHeaderColumns(cells: string[]): (SkiGridField | null)[] | null {
  const cols = cells.map((c) => {
    const t = c.trim().toLowerCase().replace(/[*:]$/, "");
    return SKI_GRID_FIELDS.find((f) => HEADERS[f].includes(t)) ?? null;
  });
  return cols.filter(Boolean).length >= 2 ? cols : null;
}

/**
 * Puts a table of cells into the rows, from the row and column the paste
 * landed in, adding rows as needed. With a header line each column goes where
 * its header says. Cells past the last column are joined into Notes, never
 * dropped.
 */
export function placeSkiTable(rows: SkiRow[], table: string[][], at: { row: number; field: SkiGridField }, newKey: () => string): SkiRow[] {
  if (table.length === 0) return rows;
  const header = skiHeaderColumns(table[0]);
  const body = header ? table.slice(1) : table;
  let start = at.row;
  if (header) {
    start = rows.length;
    for (let i = at.row; i < rows.length; i++)
      if (isBlankSki(rows[i])) {
        start = i;
        break;
      }
  }
  const out = rows.map((r) => ({ ...r }));
  const firstCol = SKI_GRID_FIELDS.indexOf(at.field);
  body.forEach((cells, i) => {
    const ri = start + i;
    while (out.length <= ri) out.push(blankSkiRow(newKey()));
    const row = out[ri];
    const extra: string[] = [];
    cells.forEach((cell, j) => {
      const field = header ? header[j] : SKI_GRID_FIELDS[firstCol + j];
      if (!field) {
        if (cell) extra.push(cell);
        return;
      }
      row[field] = cell;
    });
    if (extra.length) row.notes = [row.notes, ...extra].filter(Boolean).join(" · ");
  });
  return out;
}

/** "skier id|pair name", for refusing a pair the skier already has (a second Save after a dropped connection). */
export const pairKey = (skierId: string, name: string) => `${skierId}|${nameKey(name)}`;
