// Wax box → Skis → Chart: one row per pair, with the last wax job put on it.
// Pure, so the columns, the layer order and the sorting can be tested; the
// page reads the rows and SkiChart draws them.

export type ChartColumn = {
  key: string;
  label: string;
  /** Ticked the first time (the owner's list); every other column is offered under Columns. */
  first: boolean;
  /** How the column sorts: text A–Z, a number, or a date. */
  kind: "text" | "number" | "date";
};

export const CHART_COLUMNS: ChartColumn[] = [
  { key: "skier", label: "Skier", first: true, kind: "text" },
  { key: "ski", label: "Ski", first: true, kind: "text" },
  { key: "waxed", label: "Last waxed", first: true, kind: "date" },
  { key: "glide1", label: "Glide layer 1", first: true, kind: "text" },
  { key: "glide2", label: "Glide layer 2", first: true, kind: "text" },
  { key: "glide3", label: "Glide layer 3", first: true, kind: "text" },
  { key: "grip1", label: "Grip layer 1", first: true, kind: "text" },
  { key: "grip2", label: "Grip layer 2", first: true, kind: "text" },
  { key: "grip3", label: "Grip layer 3", first: true, kind: "text" },
  { key: "technique", label: "Technique", first: false, kind: "text" },
  { key: "gripType", label: "Grip type", first: false, kind: "text" },
  { key: "maker", label: "Maker and model", first: false, kind: "text" },
  { key: "length", label: "Length", first: false, kind: "number" },
  { key: "grind", label: "Grind", first: false, kind: "text" },
  { key: "venue", label: "Venue", first: false, kind: "text" },
  { key: "days", label: "Days skied on it", first: false, kind: "number" },
  { key: "glideRating", label: "Last glide rating", first: false, kind: "number" },
  { key: "gripRating", label: "Last grip rating", first: false, kind: "number" },
  { key: "snow", label: "Snow °C", first: false, kind: "number" },
];

export const FIRST_COLUMNS = CHART_COLUMNS.filter((c) => c.first).map((c) => c.key);

/** One cell: what is shown, and (for dates and numbers) what it sorts by. Null is "–". */
export type Cell = { text: string; sort: string | number } | null;
export type ChartRow = { id: string; cells: Record<string, Cell> };

export type ChartLayer = { zone: "glide" | "grip"; position: number; wax: string | null };

/**
 * A zone's waxes in the order they went on, into three columns. A fourth or
 * later layer is not dropped: the third column says how many more there are.
 */
export function layerColumns(layers: ChartLayer[], zone: "glide" | "grip", first: string[] = []): (string | null)[] {
  const names = [
    ...first,
    ...layers
      .filter((l) => l.zone === zone)
      .sort((a, b) => a.position - b.position)
      .map((l) => l.wax ?? "Unnamed wax"),
  ];
  const out: (string | null)[] = [names[0] ?? null, names[1] ?? null, names[2] ?? null];
  if (names.length > 3) out[2] = `${names[2]} (+${names.length - 3} more)`;
  return out;
}

const text = (v: string | null | undefined): Cell => (v ? { text: v, sort: v.toLowerCase() } : null);
const num = (v: number | null | undefined, shown?: string): Cell =>
  typeof v === "number" && Number.isFinite(v) ? { text: shown ?? String(v), sort: v } : null;

export type ChartInput = {
  ski: { id: string; name: string; technique: string; gripType: string | null; maker: string | null; grind: string | null; length?: number | null; skin?: boolean };
  skier: string;
  /** The last wax job on the pair (a later day on the same wax does not count), or null if never waxed. */
  job: {
    /** ISO; shown in the reader's own time zone by the page. */
    waxedAt: string;
    venue: string | null;
    layers: ChartLayer[];
    days: number;
    glideRating: number | null;
    gripRating: number | null;
    snowTempC: number | null;
  } | null;
};

export function chartRow({ ski, skier, job }: ChartInput): ChartRow {
  const glide = job ? layerColumns(job.layers, "glide") : [null, null, null];
  // A skin ski's grip is its skin (the owner's call): always the first grip
  // layer, waxed or not; anything put on the grip zone (skin care) follows.
  const skin = ski.skin ? ["Skin"] : [];
  const grip = layerColumns(job?.layers ?? [], "grip", skin);
  const snow = job?.snowTempC;
  return {
    id: ski.id,
    cells: {
      skier: text(skier),
      ski: text(ski.name),
      // The text is filled in on the device (the reader's own date); the ISO sorts.
      waxed: job ? { text: job.waxedAt, sort: job.waxedAt } : null,
      glide1: text(glide[0]),
      glide2: text(glide[1]),
      glide3: text(glide[2]),
      grip1: text(grip[0]),
      grip2: text(grip[1]),
      grip3: text(grip[2]),
      technique: text(ski.technique),
      gripType: text(ski.gripType),
      maker: text(ski.maker),
      length: num(ski.length, ski.length ? `${ski.length} cm` : undefined),
      grind: text(ski.grind),
      venue: text(job?.venue),
      days: num(job?.days),
      glideRating: num(job?.glideRating, job?.glideRating ? `${job.glideRating}/5` : undefined),
      gripRating: num(job?.gripRating, job?.gripRating ? `${job.gripRating}/5` : undefined),
      snow: num(snow, typeof snow === "number" ? `${snow > 0 ? "+" : ""}${snow}`.replace("-", "−") : undefined),
    },
  };
}

/** Rows sorted on one column; empty cells always last, whichever way. */
export function sortRows(rows: ChartRow[], key: string, dir: "asc" | "desc"): ChartRow[] {
  const sign = dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = a.cells[key];
    const y = b.cells[key];
    if (!x || !y) return x ? -1 : y ? 1 : 0;
    return (x.sort < y.sort ? -1 : x.sort > y.sort ? 1 : 0) * sign;
  });
}

/** The columns saved on a device, kept only if they still exist; else the first set. */
export function readColumns(saved: unknown): string[] {
  if (!Array.isArray(saved)) return FIRST_COLUMNS;
  const known = new Set(CHART_COLUMNS.map((c) => c.key));
  const kept = saved.filter((k): k is string => typeof k === "string" && known.has(k));
  return kept.length > 0 ? CHART_COLUMNS.map((c) => c.key).filter((k) => kept.includes(k)) : FIRST_COLUMNS;
}

/** Skier and Ski stay on the left, where they stick while the rest scrolls; only the others are reordered. */
export const FIXED_COLUMNS = ["skier", "ski"];
export const DEFAULT_ORDER = CHART_COLUMNS.map((c) => c.key);

/**
 * The column order saved on a device (the owner's request: rearranged under
 * Columns), made whole: Skier and Ski first, then the saved keys that still
 * exist in their saved order, then any column added since, in its usual place.
 */
export function readOrder(saved: unknown): string[] {
  const movable = DEFAULT_ORDER.filter((k) => !FIXED_COLUMNS.includes(k));
  const kept = Array.isArray(saved) ? saved.filter((k): k is string => typeof k === "string" && movable.includes(k)) : [];
  const unique = [...new Set(kept)];
  return [...FIXED_COLUMNS, ...unique, ...movable.filter((k) => !unique.includes(k))];
}

/** The order with one movable column put at another's place (`to` is an index in the whole order). */
export function moveColumn(order: string[], key: string, to: number): string[] {
  if (FIXED_COLUMNS.includes(key) || !order.includes(key)) return order;
  const rest = order.filter((k) => k !== key);
  const at = Math.min(Math.max(to, FIXED_COLUMNS.length), rest.length);
  return [...rest.slice(0, at), key, ...rest.slice(at)];
}
