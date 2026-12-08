// Named wax boxes (the enhancement batch, item 4): "Race box", "Travel kit".
// All my waxes is not a row; it is every wax in the box (user_products), and
// it is what a plan uses unless a named box is picked.
import type { SupabaseClient } from "@supabase/supabase-js";

export type WaxBox = { id: string; name: string; items: string[] };

/** The skier's boxes, A to Z, each with the user_products ids in it. */
export async function loadWaxBoxes(supabase: SupabaseClient): Promise<WaxBox[]> {
  const [boxes, items] = await Promise.all([
    supabase.from("wax_boxes").select("id, name"),
    supabase.from("wax_box_items").select("box_id, user_product_id"),
  ]);
  const failed = boxes.error ?? items.error;
  if (failed) throw new Error(`Your wax boxes could not be loaded: ${failed.message}`);
  return sortBoxes(
    (boxes.data ?? []).map((b) => ({
      id: b.id as string,
      name: b.name as string,
      items: (items.data ?? []).filter((i) => i.box_id === b.id).map((i) => i.user_product_id as string),
    })),
  );
}

export const sortBoxes = (boxes: WaxBox[]) => [...boxes].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));

/** A box's name as typed: trimmed, inner spaces folded, 1 to 60 characters. */
export function readBoxName(raw: unknown): { name: string } | { error: string } {
  const name = String(raw ?? "").trim().replace(/\s+/g, " ");
  if (!name) return { error: "Give the box a name." };
  if (name.length > 60) return { error: "Keep the name to 60 characters." };
  return { name };
}

/** Only the waxes in the box, when one is picked; every wax for All my waxes (null). */
export function inBox<T extends { user_product_id: string | null }>(waxes: T[], box: WaxBox | null): T[] {
  if (!box) return waxes;
  const ids = new Set(box.items);
  return waxes.filter((w) => w.user_product_id !== null && ids.has(w.user_product_id));
}
