import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AccountPlan } from "@/lib/plans/plan";
import { totals, type AccountUsage } from "./usage";

/** Every account's counts, or null when they could not be read (or the reader is not an admin: the database refuses). */
export async function loadUsage(supabase: SupabaseClient): Promise<{ rows: AccountUsage[]; totals: ReturnType<typeof totals>; at: number } | null> {
  const { data, error } = await supabase.rpc("admin_usage");
  if (error) return null;
  const rows = (data ?? []) as AccountUsage[];
  const at = Date.now();
  return { rows, totals: totals(rows, at), at };
}

/** Each account's plan, by account; one with no row is on a trial. Row Level Security shows an admin every row. */
export async function loadPlans(supabase: SupabaseClient): Promise<Map<string, AccountPlan>> {
  const { data, error } = await supabase.from("account_plans").select("user_id, plan, free, shop, labels, scan");
  if (error) throw new Error(`The plans could not be loaded: ${error.message}`);
  return new Map(((data ?? []) as AccountPlan[]).map((p) => [p.user_id, p]));
}
