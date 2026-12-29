"use server";

import { createClient } from "@/lib/supabase/server";
import { readDetails } from "@/lib/wax-box/details";

/**
 * Saves one row of the wax spreadsheet. Shared waxes have no admin update
 * policy, so this goes through set_wax_details(), which changes the four
 * detail columns only and checks the admin (shared) or the owner (typed-in).
 * No refresh: the sheet keeps its own rows, so a filled row stays in view
 * under "Only waxes with gaps" until the page is opened again.
 */
export async function saveWaxDetails(productId: string, raw: unknown): Promise<{ error?: string }> {
  const read = readDetails(raw);
  if ("error" in read) return { error: read.error };
  const d = read.details;
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_wax_details", {
    p_product: productId,
    p_iron: d.iron_temp_c,
    p_snow_types: d.snow_types,
    p_humidity: d.humidity_bands,
    p_fluoro: d.fluoro_status,
  });
  return error ? { error: `Not saved: ${error.message}` } : {};
}
