import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fullName } from "@/lib/labels/shop-jobs";
import { allRows } from "@/lib/supabase/all-rows";
import type { ShopCustomer } from "./find-customer";

type Row = { skier_id: string; customer_id: string | null; skier: { name: string; first_name: string | null; last_name: string | null } | null };

/** Everyone in the shop, by whole name where it has one, A to Z: what a Customer ID box looks through. */
export async function loadCustomers(supabase: SupabaseClient, shopId: string): Promise<ShopCustomer[]> {
  const { data, error } = await allRows<Row>((a, b) =>
    supabase.from("skier_organizations").select("skier_id, customer_id, skier:skiers (name, first_name, last_name)").eq("organization_id", shopId).order("skier_id").range(a, b).returns<Row[]>(),
  );
  if (error) throw new Error(`Could not read your customers: ${error.message}`);
  return (data ?? []).map((r) => ({ id: r.skier_id, name: fullName(r.skier, "Customer"), customer_id: r.customer_id })).sort((a, b) => a.name.localeCompare(b.name));
}
