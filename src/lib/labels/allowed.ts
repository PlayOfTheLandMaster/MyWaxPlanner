import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isAdmin } from "@/lib/learn/load";

/** May this account make ski labels and keep the shop's numbers: an admin, or one ticked Ski labels on Admin → Each account. */
export async function mayUseLabels(supabase: SupabaseClient, userId: string): Promise<boolean> {
  const [admin, account] = await Promise.all([isAdmin(supabase), supabase.from("account_plans").select("labels").eq("user_id", userId).maybeSingle()]);
  return admin || Boolean(account.data?.labels);
}
