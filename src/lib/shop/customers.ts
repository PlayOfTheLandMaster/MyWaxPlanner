import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fullName } from "@/lib/labels/shop-jobs";
import { allRows } from "@/lib/supabase/all-rows";
import { summarize, type CustomerEntry, type CustomerSummary, type JobTimes } from "./customers-chart";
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

type FullRow = Row & { created_at: string; skier: (NonNullable<Row["skier"]> & { contact_email: string | null; contact_phone: string | null }) | null };

/** Everyone in the shop with their wax jobs and skis counted, for the Customers page. A shop may have thousands of each. */
export async function loadCustomerSummaries(supabase: SupabaseClient, shopId: string): Promise<CustomerSummary[]> {
  const [people, jobs, skis] = await Promise.all([
    allRows<FullRow>((a, b) =>
      supabase
        .from("skier_organizations")
        .select("skier_id, customer_id, created_at, skier:skiers (name, first_name, last_name, contact_email, contact_phone)")
        .eq("organization_id", shopId)
        .order("skier_id")
        .range(a, b)
        .returns<FullRow[]>(),
    ),
    allRows<JobTimes>((a, b) => supabase.from("wax_sessions").select("skier_id, created_at, waxed_at").is("carried_from", null).order("id").range(a, b).returns<JobTimes[]>()),
    allRows<{ skier_id: string | null }>((a, b) => supabase.from("skis").select("skier_id").order("id").range(a, b)),
  ]);
  const error = people.error ?? jobs.error ?? skis.error;
  if (error) throw new Error(`Could not read your customers: ${error.message}`);
  const entries: CustomerEntry[] = (people.data ?? []).map((r) => ({
    id: r.skier_id,
    name: fullName(r.skier, "Customer"),
    customer_id: r.customer_id,
    added_at: r.created_at,
    email: r.skier?.contact_email ?? null,
    phone: r.skier?.contact_phone ?? null,
  }));
  return summarize(entries, jobs.data ?? [], (skis.data ?? []).map((k) => k.skier_id));
}
