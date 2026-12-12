import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isAdmin } from "@/lib/learn/load";

/**
 * Whether Scan a group of waxes is offered to the signed-in user. Two switches,
 * both needed: the ANTHROPIC_API_KEY setting in Vercel (remove it and the
 * feature disappears everywhere, nothing else changes), and, while it is being
 * tried out, an admin account, so nobody else can run up a bill.
 */
export async function scanAvailable(supabase: SupabaseClient): Promise<boolean> {
  if (!process.env.ANTHROPIC_API_KEY) return false;
  return isAdmin(supabase);
}
