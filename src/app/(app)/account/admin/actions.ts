"use server";

import { revalidatePath } from "next/cache";
import type { AccountTickKey } from "@/lib/admin/accounts-chart";
import { createClient } from "@/lib/supabase/server";

/** Deletes one message. Row Level Security refuses anyone but an admin, by touching no rows rather than by an error. */
export async function deleteFeedback(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("app_feedback").delete().eq("id", id).select("id");
  if (error) throw new Error(`Could not delete the feedback: ${error.message}`);
  if (!data?.length) {
    // Already gone (deleted on another device), or not allowed: say so only if it is still there.
    const { data: still } = await supabase.from("app_feedback").select("id").eq("id", id).maybeSingle();
    if (still) throw new Error("Could not delete the feedback.");
  }
  revalidatePath("/account/admin");
  revalidatePath("/account/admin/feedback");
}

/**
 * Ticks an account as free, as a shop, or as allowed to make or scan ski labels, or unticks it. An account has no row until its first tick,
 * so this updates, then adds one if there was none (an upsert would need
 * permission to change user_id). The database refuses anyone but an admin.
 */
export async function setAccountTick(userId: string, tick: AccountTickKey, on: boolean) {
  // The name comes from the browser: only these columns.
  if (tick !== "free" && tick !== "shop" && tick !== "labels" && tick !== "scan") throw new Error("Could not save.");
  const change = { [tick]: on === true };
  const supabase = await createClient();
  const { data, error } = await supabase.from("account_plans").update(change).eq("user_id", userId).select("user_id");
  if (error) throw new Error(`Could not save: ${error.message}`);
  if (!data?.length) {
    const { error: added } = await supabase.from("account_plans").insert({ user_id: userId, ...change });
    if (added) throw new Error(`Could not save: ${added.message}`);
  }
  revalidatePath("/account/admin/usage");
}
