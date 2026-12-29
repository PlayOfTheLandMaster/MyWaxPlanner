// A shop's wax job: the temperature it is for, and what a suggestion says.
// Pure, so it is tested. The database's check holds the same range.

import { temp } from "@/lib/history/share";

export const EXPECTED_MIN = -40;
export const EXPECTED_MAX = 15;

/** The expected air temperature as typed ("-8", "−8", "-7,5"), null when empty: it is optional. */
export function readExpected(typed: unknown): { value: number | null } | { error: string } {
  const t = String(typed ?? "").trim().replace("−", "-").replace(",", ".");
  if (!t) return { value: null };
  const n = Number(t);
  if (!Number.isFinite(n) || n < EXPECTED_MIN || n > EXPECTED_MAX) return { error: `Expected temperature should be a number from ${EXPECTED_MIN} to ${EXPECTED_MAX}.` };
  return { value: Math.round(n * 10) / 10 || 0 };
}

export type LayerSuggestion = { /** The box row picked, or null with only a note. */ waxId: string | null; note: string };

/** What one layer's Suggest button says, from the plan's own layer: a wax to buy is never offered, as it cannot go on the skis today. */
export function suggestionFor(
  layer: { pick: { product: { user_product_id: string | null }; reasons: string[] } | null; boxFits: boolean } | undefined,
  expected: number,
): LayerSuggestion {
  if (!layer) return { waxId: null, note: "There is no suggestion for this kind of layer." };
  const waxId = layer.pick?.product.user_product_id ?? null;
  if (!layer.pick || !waxId) return { waxId: null, note: `Nothing in your wax box suits this layer at ${temp(expected)}.` };
  const why = layer.pick.reasons[0] || "the best match in your wax box";
  if (!layer.boxFits) return { waxId, note: `Nothing in your wax box covers ${temp(expected)}. This is the closest.` };
  return { waxId, note: `${why[0].toUpperCase()}${why.slice(1)}.` };
}
