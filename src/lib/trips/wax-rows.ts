// Quick entry's wax jobs grid (the owner's request, Part 2): a row per skier
// on a trip, for one day, with one glide wax, one top coat and one grip wax.
// Pure, so it can be tested; the save is grid-actions in /trips/[id]/jobs.

export const WAX_FIELDS = ["glide", "topcoat", "grip", "waxedBy", "notes"] as const;
export type WaxField = (typeof WAX_FIELDS)[number];

export type WaxRow = Record<WaxField, string> & {
  key: string;
  skierId: string;
  /** A pair's id, or "classic" / "skate" for a skier with no pair of skis. */
  ski: string;
  skip: boolean;
};

export const WAX_FIELD_LABELS: Record<WaxField, string> = {
  glide: "Glide wax",
  topcoat: "Top coat",
  grip: "Grip wax",
  waxedBy: "Waxed by",
  notes: "Notes",
};

export type Pair = {
  id: string;
  name: string;
  technique: "classic" | "skate";
  skier_id: string | null;
  /** Classic only: waxable, skin, zero or hairies (Suggest for everyone asks for grip wax on waxable alone). */
  category?: string | null;
};
export const NO_PAIR = ["classic", "skate"] as const;

export const blankWaxRow = (key: string, skierId = "", ski = ""): WaxRow => ({
  key,
  skierId,
  ski,
  skip: false,
  glide: "",
  topcoat: "",
  grip: "",
  waxedBy: "",
  notes: "",
});

/**
 * No wax and no note: not a wax job. A row left as the grid filled it in is
 * one, and so is a row with only Waxed by, which a saved row keeps for the
 * next day's jobs.
 */
export const isEmptyJob = (r: WaxRow) => !r.glide.trim() && !r.topcoat.trim() && !r.grip.trim() && !r.notes.trim();

/** The pair a row starts on: the only pair, else the only one of the skier's usual technique. */
export function defaultPair(pairs: Pair[], usual: string | null): string {
  if (pairs.length === 1) return pairs[0].id;
  const usualOnes = pairs.filter((p) => p.technique === usual);
  if (usualOnes.length === 1) return usualOnes[0].id;
  if (pairs.length === 0 && (usual === "classic" || usual === "skate")) return usual;
  return "";
}

/** Classic or skate, from the pair picked (or the no-pair choice). */
export function techniqueOf(ski: string, pairs: Pair[]): "classic" | "skate" | null {
  if (ski === "classic" || ski === "skate") return ski;
  return pairs.find((p) => p.id === ski)?.technique ?? null;
}

/** What is wrong with a row, by cell ("ski" for the pull-down). A skipped or empty row has nothing wrong. */
export function waxRowProblems(r: WaxRow, pairs: Pair[]): Partial<Record<WaxField | "ski", string>> {
  const out: Partial<Record<WaxField | "ski", string>> = {};
  if (r.skip || isEmptyJob(r)) return out;
  const own = pairs.filter((p) => p.skier_id === r.skierId);
  if (!r.ski) out.ski = own.length ? "Pick the pair of skis." : "Pick classic or skate.";
  else if (own.length && !own.some((p) => p.id === r.ski)) out.ski = "Pick one of this skier's pairs.";
  else if (!own.length && r.ski !== "classic" && r.ski !== "skate") out.ski = "Pick classic or skate.";
  if (!r.glide.trim() && !r.topcoat.trim() && !r.grip.trim()) out.glide = "Add a glide or grip wax.";
  if (r.grip.trim() && techniqueOf(r.ski, pairs) === "skate") out.grip = "Grip wax is for classic skis.";
  for (const f of ["glide", "topcoat", "grip"] as const) if (r[f].length > 120) out[f] = "Keep a wax's name under 120 characters.";
  if (r.waxedBy.length > 80) out.waxedBy = "Keep the name under 80 characters.";
  if (r.notes.length > 500) out.notes = "Keep the notes under 500 characters.";
  return out;
}

const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();

/** A wax typed in the grid, matched to the box by its full name (case and spacing ignored), else null: kept as typed, for that job only. */
export function matchWax<T extends { id: string; label: string }>(typed: string, box: T[]): T | null {
  const k = norm(typed);
  return k ? (box.find((w) => norm(w.label) === k) ?? null) : null;
}

/** The days of a trip, first to last (at most 31, so a typo in a year cannot make a list of thousands). */
export function tripDays(starts: string, ends: string | null): string[] {
  const first = Date.parse(`${starts}T00:00:00Z`);
  const last = Date.parse(`${ends ?? starts}T00:00:00Z`);
  if (Number.isNaN(first)) return [];
  const out: string[] = [];
  for (let t = first; t <= (Number.isNaN(last) ? first : last) && out.length < 31; t += 86_400_000)
    out.push(new Date(t).toISOString().slice(0, 10));
  return out;
}

/** The day the grid opens on: today when it is a day of the trip, else its first day. */
export function startDay(days: string[], today: string): string {
  return days.includes(today) ? today : (days.find((d) => d > today) ?? days[days.length - 1] ?? today);
}

/** The layers a row saves, in order: glide, top coat, then grip on classic. */
export function layersOf(r: WaxRow, box: { id: string; label: string }[]) {
  const layer = (zone: "glide" | "grip", layer_role: string, typed: string) => {
    const hit = matchWax(typed, box);
    return { zone, layer_role, user_product_id: hit?.id ?? null, custom_product: hit ? null : typed.trim().replace(/\s+/g, " ") };
  };
  const out = [];
  if (r.glide.trim()) out.push(layer("glide", "temperature", r.glide));
  if (r.topcoat.trim()) out.push(layer("glide", "top_coat", r.topcoat));
  if (r.grip.trim()) out.push(layer("grip", "kick", r.grip));
  return out;
}

// Suggest for everyone (the UX plan's layout 3): the app's suggestion for the
// day, for every row nobody has typed a wax into yet. The engine is asked once
// per kind of ski, not once per skier, as its answer depends on nothing else
// in a row.

/** A row Suggest for everyone fills: not skipped, no wax typed, the skis picked. */
export const wantsSuggestion = (r: WaxRow, pairs: Pair[]) =>
  !r.skip && !r.glide.trim() && !r.topcoat.trim() && !r.grip.trim() && techniqueOf(r.ski, pairs) !== null;

/** What a row's suggestion depends on: skate, or classic and its grip type (a classic row with no pair counts as waxable). */
export function suggestionKind(ski: string, pairs: Pair[]): "skate" | `classic:${string}` | null {
  const t = techniqueOf(ski, pairs);
  if (t === "skate") return "skate";
  if (t === "classic") return `classic:${pairs.find((p) => p.id === ski)?.category ?? "waxable"}`;
  return null;
}

export type Suggestion = { glide: string; grip: string };

/** Fills each row that wants it from its kind's suggestion; grip only on classic. Returns the rows and how many changed. */
export function fillSuggestions(rows: WaxRow[], pairs: Pair[], byKind: Record<string, Suggestion>): { rows: WaxRow[]; filled: number } {
  let filled = 0;
  const out = rows.map((r) => {
    if (!wantsSuggestion(r, pairs)) return r;
    const s = byKind[suggestionKind(r.ski, pairs) ?? ""];
    if (!s || (!s.glide && !s.grip)) return r;
    filled++;
    return { ...r, glide: s.glide, grip: techniqueOf(r.ski, pairs) === "classic" ? s.grip : "" };
  });
  return { rows: out, filled };
}

/** One row's waxes given to the ticked rows (Copy row to ticked rows): grip only where the ticked row is classic. */
export function copyRowTo(rows: WaxRow[], from: WaxRow, ticked: Set<string>, pairs: Pair[]): WaxRow[] {
  return rows.map((r) =>
    ticked.has(r.key) && r.key !== from.key
      ? {
          ...r,
          glide: from.glide,
          topcoat: from.topcoat,
          grip: techniqueOf(r.ski, pairs) === "skate" ? "" : from.grip,
        }
      : r,
  );
}

/** Same wax for ticked skiers (on a phone): only the boxes filled in are given, grip only to classic rows. */
export function sameWaxFor(rows: WaxRow[], ticked: Set<string>, pairs: Pair[], wax: { glide: string; grip: string }): WaxRow[] {
  const glide = wax.glide.trim();
  const grip = wax.grip.trim();
  return rows.map((r) => {
    if (!ticked.has(r.key)) return r;
    const next = { ...r };
    if (glide) next.glide = glide;
    if (grip && techniqueOf(r.ski, pairs) !== "skate") next.grip = grip;
    return next;
  });
}
