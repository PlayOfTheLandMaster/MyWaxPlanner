import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { allRows } from "@/lib/supabase/all-rows";

export type Organization = {
  id: string;
  user_id: string;
  name: string;
  kind: string;
  city: string | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  notes: string | null;
  archived_at: string | null;
  /** In the public org-logos bucket: <user>/<organization>/<file>. */
  logo_path: string | null;
  /** A shop's round icon, beside the logo there; for small circles. */
  icon_path: string | null;
  /** Checked by readWebsite; shown on the shop's ski labels. */
  website: string | null;
  /** A shop's Today's wax; read it with readDayWax. */
  day_wax: unknown;
};

export type Membership = { skier_id: string; organization_id: string; role: string | null; group_label: string | null; /** The shop's own number for them. */ customer_id: string | null };

const ORG_COLUMNS = "id, user_id, name, kind, city, contact_name, contact_email, contact_phone, notes, archived_at, logo_path, icon_path, website, day_wax";

/** The account's organizations, A–Z, archived ones included (each screen decides whether to show them). */
export async function loadOrganizations(supabase: SupabaseClient): Promise<Organization[]> {
  const { data, error } = await supabase.from("organizations").select(ORG_COLUMNS).order("name");
  if (error) throw new Error(`Could not read your organizations: ${error.message}`);
  return (data ?? []) as Organization[];
}

export async function loadOrganization(supabase: SupabaseClient, id: string): Promise<Organization | null> {
  const { data, error } = await supabase.from("organizations").select(ORG_COLUMNS).eq("id", id).maybeSingle();
  // A malformed id in the address is "not found", not an error screen.
  if (error && error.code !== "22P02") throw new Error(`Could not read the organization: ${error.message}`);
  return (data as Organization | null) ?? null;
}

/** Every membership on the account, or one organization's. */
export async function loadMemberships(supabase: SupabaseClient, organizationId?: string): Promise<Membership[]> {
  // A shop may have more than the 1,000 rows one read returns.
  const { data, error } = await allRows<Membership>((a, b) => {
    let q = supabase.from("skier_organizations").select("skier_id, organization_id, role, group_label, customer_id");
    if (organizationId) q = q.eq("organization_id", organizationId);
    return q.order("skier_id").order("organization_id").range(a, b).returns<Membership[]>();
  });
  if (error) throw new Error(`Could not read who is in your organizations: ${error.message}`);
  return data ?? [];
}

/**
 * The skiers in any of these organizations, for a filter. An empty list
 * means nobody matches, which is what the filter must then show: never
 * "no filter".
 */
export async function skiersInOrganizations(supabase: SupabaseClient, organizationIds: string[]): Promise<string[]> {
  if (organizationIds.length === 0) return [];
  const { data, error } = await supabase.from("skier_organizations").select("skier_id").in("organization_id", organizationIds);
  if (error) throw new Error(`Could not read who is in the organization: ${error.message}`);
  return [...new Set((data ?? []).map((r) => r.skier_id as string))];
}
