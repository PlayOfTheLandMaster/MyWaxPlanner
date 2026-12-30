// Wax box → Skis → Chart: one row per pair, with the last wax job put on it.
// Pure, so the columns, the layer order and the sorting can be tested; the
// page reads the rows and SkiChart draws them.

import { showSkiCode } from "./code";
import { paceInput } from "@/lib/history/pace";
import { columnSet, numCell as num, sortRows, textCell as text, type Cell, type ChartColumn, type ChartRow } from "@/lib/chart/columns";

export { sortRows, type Cell, type ChartColumn, type ChartRow };

export const CHART_COLUMNS: ChartColumn[] = [
  { key: "skier", label: "Skier", first: true, kind: "text" },
  { key: "ski", label: "Ski", first: true, kind: "text" },
  // The pair's own ID, never changed (the owner's request, 30 December 2026).
  { key: "code", label: "Ski ID", first: true, kind: "text" },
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
  // The skier's own moving pace from Strava, latest day on this wax (the owner's request, 12 December 2026).
  { key: "pace", label: "Last pace", first: false, kind: "number" },
  { key: "snow", label: "Snow °C", first: false, kind: "number" },
];

/** Skier and Ski stay on the left, where they stick while the rest scrolls; only the others are reordered. */
export const FIXED_COLUMNS = ["skier", "ski"];
export const SKI_COLUMNS = columnSet(CHART_COLUMNS, FIXED_COLUMNS);
export const FIRST_COLUMNS = SKI_COLUMNS.first;
export const DEFAULT_ORDER = SKI_COLUMNS.defaultOrder;
export const readColumns = SKI_COLUMNS.readColumns;
/** The column order saved on a device (the owner's request: rearranged under Columns), made whole. */
export const readOrder = SKI_COLUMNS.readOrder;
export const moveColumn = SKI_COLUMNS.moveColumn;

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


export type ChartInput = {
  ski: { id: string; code?: string; name: string; technique: string; gripType: string | null; maker: string | null; grind: string | null; length?: number | null; skin?: boolean };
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
    /** The latest pace entered on this wax job, seconds per km; never calculated. */
    pace?: number | null;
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
      code: text(ski.code && showSkiCode(ski.code)),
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
      // Shown as min/km, sorted on the seconds: lowest is fastest.
      pace: job?.pace ? num(job.pace, `${paceInput(job.pace, "min_km")} /km`) : null,
      snow: num(snow, typeof snow === "number" ? `${snow > 0 ? "+" : ""}${snow}`.replace("-", "−") : undefined),
    },
  };
}
