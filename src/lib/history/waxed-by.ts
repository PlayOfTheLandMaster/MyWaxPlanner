import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/** The rated sessions waxed by any of these names (History's Waxed by filter). */
export async function sessionsWaxedBy(supabase: SupabaseClient, names: string[]): Promise<string[]> {
  if (names.length === 0) return [];
  const { data, error } = await supabase.from("wax_sessions").select("id").in("waxed_by", names).eq("status", "completed").limit(2000);
  if (error) throw new Error(`Could not read who waxed: ${error.message}`);
  return (data ?? []).map((r) => r.id as string);
}

/** Every name typed under Waxed by on this account's wax jobs, A to Z. */
export async function waxedByNames(supabase: SupabaseClient): Promise<string[]> {
  const { data } = await supabase.from("wax_sessions").select("waxed_by").not("waxed_by", "is", null).limit(2000);
  return [...new Set((data ?? []).map((r) => r.waxed_by as string))].sort((a, b) => a.localeCompare(b));
}
