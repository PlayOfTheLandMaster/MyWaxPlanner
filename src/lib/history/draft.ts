// An unsaved wax job, kept in the browser while it is being filled in, so
// leaving the page (for another tab, the Wax box…) and coming back loses
// nothing. Per device and browser, for the day it was started only, and
// cleared by Save or Cancel. Nothing reaches the database until Save. Pure,
// so the rules can be tested; the form does the reading and writing.

export const DRAFT_PREFIX = "mwp-draft:";

export type Draft = {
  v: 1;
  /** The reader's own date it was started, "2026-11-18": only today's is restored. */
  day: string;
  /** The moment it was last touched, for a shop to tell two apart. Drafts from before have none. */
  at?: string;
  /** The form's own state: technique, skis, layers and the rest. */
  state: Record<string, unknown>;
  /** Fields the form came with (a shop's Expected temperature from Today's wax): left as they were, they are nobody's work. */
  prefilled?: Record<string, string>;
  /** Plain named fields (notes, conditions…), as typed: name → value(s). */
  fields: Record<string, string | string[]>;
};

/** Where a form's draft is kept: one per form (Record, a copy, an edit) and skier. */
export function draftKey(form: string): string {
  return `${DRAFT_PREFIX}${form}`;
}

/** The draft stored under a key, if it is today's and well formed; else null. */
export function readDraft(raw: string | null, today: string): Draft | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Partial<Draft>;
    if (d.v !== 1 || d.day !== today || typeof d.state !== "object" || d.state === null || typeof d.fields !== "object" || d.fields === null) return null;
    return d as Draft;
  } catch {
    return null;
  }
}

/** The form's named fields worth keeping: not hidden ones, not those the form's own state already holds. */
export function draftFields(entries: Iterable<[string, FormDataEntryValue]>, skip: ReadonlySet<string>): Record<string, string | string[]> {
  const out: Record<string, string | string[]> = {};
  for (const [name, value] of entries) {
    if (skip.has(name) || typeof value !== "string") continue;
    const prev = out[name];
    out[name] = prev === undefined ? value : Array.isArray(prev) ? [...prev, value] : [prev, value];
  }
  return out;
}

/** Whether anything was entered: an empty draft is not worth a "restored" note. */
export function hasContent(fields: Record<string, string | string[]>): boolean {
  return Object.values(fields).some((v) => (Array.isArray(v) ? v.some((x) => x.trim() !== "") : v.trim() !== ""));
}

/**
 * Whether a draft holds a wax job someone actually started: a wax on a layer,
 * a finish step, or something typed. A tap on the technique or the skis alone
 * is not one, or every visit after a stray tap said "restored" (the owner was
 * confused by exactly that, with nothing on the Sessions tab). Nor is a shop's
 * today's wax, filled in before anyone touched the form.
 */
export function worthRestoring(d: Draft): boolean {
  const layers = Array.isArray(d.state.layers) ? (d.state.layers as { user_product_id?: string; custom_product?: string; day?: boolean }[]) : [];
  const tags = Array.isArray(d.state.tags) ? d.state.tags : [];
  return layers.some((l) => !l.day && (!!l.user_product_id || !!l.custom_product?.trim())) || tags.length > 0 || hasContent(Object.fromEntries(Object.entries(d.fields).filter(([k, v]) => d.prefilled?.[k] !== v)));
}

type DraftLayer = { zone?: string; user_product_id?: string; custom_product?: string; iron_temp_c?: string; passes?: string; scrape_brush_steps?: string };

/** A layer with its wax, picked or typed. */
export const hasWax = (l: Pick<DraftLayer, "user_product_id" | "custom_product">) => Boolean(l.user_product_id || l.custom_product?.trim());

/**
 * The layers a draft brings back: an added layer nobody filled in is dropped.
 * One stray tap on + Glide layer once filled the screen with a second set of
 * boxes on every visit (the owner's report, 29 December 2026).
 */
export function withoutEmptyExtras<L extends DraftLayer>(layers: L[]): L[] {
  const kept = layers.filter((l) => hasWax(l) || [l.iron_temp_c, l.passes, l.scrape_brush_steps].some((v) => v?.trim()));
  return kept.length > 0 ? kept : layers.slice(0, 1);
}

/** Every new wax job begun for one of a shop's customers, whatever was typed with their ID. */
export const shopDrafts = (customer: string) => `shop:${customer}:`;

export type UnfinishedDraft = { name: string; draft: Draft };

/**
 * A customer's unfinished wax jobs on this device today, the latest first. A
 * Transaction number alone is not one: it is filled in before the form opens,
 * so a single stray tap would count.
 */
export function unfinishedDrafts(stored: Iterable<[string, string | null]>, prefix: string, today: string): UnfinishedDraft[] {
  const out: UnfinishedDraft[] = [];
  for (const [key, raw] of stored) {
    if (!key.startsWith(draftKey(prefix))) continue;
    const draft = readDraft(raw, today);
    if (!draft) continue;
    const { transaction_no, ...fields } = draft.fields;
    void transaction_no;
    if (worthRestoring({ ...draft, fields })) out.push({ name: key.slice(DRAFT_PREFIX.length), draft });
  }
  return out.sort((a, b) => (b.draft.at ?? "").localeCompare(a.draft.at ?? ""));
}

/** A name of its own for another job, so it is never written over an unfinished one. */
export function freeDraftName(name: string, taken: readonly string[]): string {
  if (!taken.includes(name)) return name;
  let n = 2;
  while (taken.includes(`${name}#${n}`)) n++;
  return `${name}#${n}`;
}

/** What an unfinished job is, in words: its skis, its waxes and its number. */
export function draftSummary(
  draft: Draft,
  options: { skis: { id: string; name: string }[]; waxes: { id: string; label: string }[] },
): { ski: string | null; waxes: string[]; transaction: string | null; at: string | null } {
  const s = draft.state as { skiId?: string; technique?: string; layers?: DraftLayer[]; addedSkis?: { id: string; name: string }[]; addedWaxes?: { id: string; label: string }[] };
  const ski = [...options.skis, ...(s.addedSkis ?? [])].find((k) => k.id === s.skiId)?.name ?? null;
  const box = [...options.waxes, ...(s.addedWaxes ?? [])];
  const waxes = (s.layers ?? [])
    .filter((l) => s.technique === "classic" || l.zone !== "grip")
    .map((l) => box.find((w) => w.id === l.user_product_id)?.label ?? l.custom_product?.trim() ?? "")
    .filter((w) => w !== "");
  const tx = draft.fields.transaction_no;
  return { ski, waxes, transaction: (typeof tx === "string" && tx.trim()) || null, at: draft.at ?? null };
}
