import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isAdmin } from "@/lib/learn/load";
import { loadShop } from "@/lib/shop/load";

/** May this account make ski labels: an admin, or one ticked Ski labels on Admin → Each account. */
export async function mayUseLabels(supabase: SupabaseClient, userId: string): Promise<boolean> {
  const [admin, account] = await Promise.all([isAdmin(supabase), supabase.from("account_plans").select("labels").eq("user_id", userId).maybeSingle()]);
  return admin || Boolean(account.data?.labels);
}

/** May this account keep customer and transaction numbers, and search and download by them: any shop, and anyone who may make labels. */
export async function mayUseNumbers(supabase: SupabaseClient, userId: string): Promise<boolean> {
  return (await loadShop()) !== null || mayUseLabels(supabase, userId);
}
