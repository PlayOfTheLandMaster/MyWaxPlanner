import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { totals, type AccountUsage } from "./usage";

/** Every account's counts, or null when they could not be read (or the reader is not an admin: the database refuses). */
export async function loadUsage(supabase: SupabaseClient): Promise<{ rows: AccountUsage[]; totals: ReturnType<typeof totals> } | null> {
  const { data, error } = await supabase.rpc("admin_usage");
  if (error) return null;
  const rows = (data ?? []) as AccountUsage[];
  return { rows, totals: totals(rows, Date.now()) };
}
