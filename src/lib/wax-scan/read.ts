// What the AI is asked to read off a photo of waxes, and the check its answer
// must pass. Pure, so the shape and the check are tested without calling it.

import type { ReadWax } from "./match";

export type ScanGroup = "glide" | "grip";

/** The answer's shape, sent as structured output (output_config.format). */
export const READ_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["waxes"],
  properties: {
    waxes: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["brand", "name", "low_c", "high_c", "where", "legible"],
        properties: {
          brand: { type: ["string", "null"] },
          name: { type: "string" },
          low_c: { type: ["number", "null"] },
          high_c: { type: ["number", "null"] },
          where: { type: "string" },
          legible: { type: "string", enum: ["clear", "partly"] },
        },
      },
    },
  },
} as const;

/** The most waxes one photo may hold: more and the labels are too small to read. */
export const MAX_WAXES = 20;

export function scanPrompt(group: ScanGroup, brands: string[]): string {
  const kind = group === "glide" ? "glide waxes (blocks, liquids, pastes, powders and top coats)" : "grip waxes (hard wax tins, klister tubes, binders and grip sprays)";
  return [
    `This photo shows cross-country ski ${kind} laid out on a flat surface.`,
    "Read the label of each one and list them, one entry per container, in reading order (top row first, left to right).",
    "",
    "For each container:",
    "- brand: the maker as printed. These makers are known, so use one of these spellings when the label is one of them: " + brands.join(", ") + ". Use null if no maker can be read.",
    "- name: the product name exactly as printed, without the maker (for example \"V40 Blue Extra\" or \"KX45 Violet\"). Keep model numbers and colour words.",
    "- low_c and high_c: the temperature range printed on the label, in °C, colder end in low_c. If two ranges are printed (new snow and old snow), give the new-snow one. If only °F is printed, convert to °C rounded to one decimal. Use null for both when no range can be read. Never guess a range from the name or the colour.",
    "- where: where it sits in the photo, in a few plain words (\"top row, second from left\").",
    "- legible: \"clear\" if the maker, the name and any range are fully readable; \"partly\" if any of them is hidden, blurred, cut off or uncertain.",
    "",
    "Only list what is printed. Do not add a wax you cannot see, and do not correct a label to a product you know. Leave out anything that is not a wax (brushes, irons, scrapers, corks).",
    `List at most ${MAX_WAXES}. If there are no waxes, return an empty list.`,
  ].join("\n");
}

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) && v > -60 && v < 40 ? Math.round(v * 10) / 10 : null);
const text = (v: unknown, max: number): string => (typeof v === "string" ? v.trim().slice(0, max) : "");

/**
 * The AI's answer, checked: anything malformed is dropped rather than trusted.
 * A range needs both ends; a single end is no range at all.
 */
export function readAnswer(raw: unknown): ReadWax[] {
  const list = raw && typeof raw === "object" && Array.isArray((raw as { waxes?: unknown }).waxes) ? (raw as { waxes: unknown[] }).waxes : [];
  const out: ReadWax[] = [];
  for (const item of list.slice(0, MAX_WAXES)) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    const name = text(r.name, 120);
    if (!name) continue;
    const brand = text(r.brand, 60) || null;
    let low = num(r.low_c);
    let high = num(r.high_c);
    if (low === null || high === null) low = high = null;
    else if (low > high) [low, high] = [high, low];
    out.push({ brand, name, low_c: low, high_c: high, where: text(r.where, 80), legible: r.legible === "clear" ? "clear" : "partly" });
  }
  return out;
}
