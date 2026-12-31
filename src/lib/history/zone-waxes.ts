import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { allRows } from "@/lib/supabase/all-rows";
import { byZone, type ZoneLayer, type ZoneWaxes } from "./waxes-by-zone";

/**
 * The glide waxes and the grip waxes of every session, for History's two columns: the view
 * (wax_session_list) has them in one piece of text. Read whole, as the ratings are, rather than
 * by the sessions listed, as a list of ids in the address would not be short.
 */
export async function loadZoneWaxes(supabase: SupabaseClient): Promise<Map<string, ZoneWaxes>> {
  const { data, error } = await allRows<ZoneLayer>(
    (a, b) =>
      supabase
        .from("wax_session_layers")
        .select("session_id, zone, position, custom_product, product:products (name, brand:brands (name))")
        .order("id")
        .range(a, b) as unknown as PromiseLike<{ data: ZoneLayer[] | null; error: { message: string } | null }>,
  );
  // Said, not shown as dashes: they would read as no wax used.
  if (error) throw new Error(`Could not read your waxes: ${error.message}`);
  return byZone(data ?? []);
}
