import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadShop } from "./load";
import { fullName } from "@/lib/labels/shop-jobs";

export type CustomerMatch = { skier_id: string; customer_id: string | null; name: string };

/** Who in the shop has this Customer ID, whatever its capitals. */
export async function withCustomerId(supabase: SupabaseClient, shopId: string, value: string): Promise<{ found: CustomerMatch[] } | { error: string }> {
  const { data, error } = await supabase
    .from("skier_organizations")
    .select("skier_id, customer_id, skier:skiers (name, first_name, last_name)")
    .eq("organization_id", shopId)
    // The wildcards are plain characters here.
    .ilike("customer_id", value.replace(/[\\%_]/g, "\\$&"));
  if (error) return { error: `Could not check the Customer ID: ${error.message}` };
  const shop = await loadShop();
  type Named = Parameters<typeof fullName>[0];
  return {
    found: (data ?? []).map((r) => ({
      skier_id: r.skier_id as string,
      customer_id: r.customer_id as string | null,
      name: shop ? fullName(r.skier as unknown as Named, "another customer") : ((r.skier as unknown as Named)?.name ?? "another customer"),
    })),
  };
}

/** Why this Customer ID cannot be used: somebody else in the shop has it. Null when it is free. */
export async function idTaken(supabase: SupabaseClient, shopId: string, value: string, except?: string): Promise<string | null> {
  const r = await withCustomerId(supabase, shopId, value);
  if ("error" in r) return r.error;
  const other = r.found.find((f) => f.skier_id !== except);
  return other ? `${value} is already ${other.name}'s Customer ID.` : null;
}
