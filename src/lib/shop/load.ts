import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { supabaseUrl } from "@/lib/supabase/env";
import { currentUser } from "@/lib/auth/current-user";
import { loadOrganizations, type Organization } from "@/lib/organizations/load";
import { logoUrl } from "@/lib/organizations/logo";
import { sayFor } from "./words";

export type Shop = {
  /** Its name, logo and customers. Null until the shop has added itself. */
  org: Organization | null;
  logo: string | null;
  /** For small circles: its round icon, else its logo. */
  icon: string | null;
  /** Ticked Ski labels as well: its own tick, a paid extra. */
  labels: boolean;
  /** Ticked Label scanning: a scanned label starts the next wax job. */
  scan: boolean;
};

/** The account's shop when it is ticked Shop on Admin → Each account, else null. Read once per request. */
export const loadShop = cache(async (): Promise<Shop | null> => {
  const user = await currentUser();
  if (!user) return null;
  const supabase = await createClient();
  // Named: an admin may read every account's row.
  const { data, error } = await supabase.from("account_plans").select("shop, labels, scan").eq("user_id", user.id).maybeSingle();
  // Drawn as an ordinary account this once, rather than every screen going down.
  if (error) console.error(`Could not read whether this account is a shop: ${error.message}`);
  if (!data?.shop) return null;
  const active = (await loadOrganizations(supabase)).filter((o) => !o.archived_at);
  const org = active.find((o) => o.kind === "shop") ?? active[0] ?? null;
  const logo = org ? logoUrl(supabaseUrl(), org.logo_path) : null;
  const icon = org ? logoUrl(supabaseUrl(), org.icon_path) : null;
  return { org, logo, icon: icon ?? logo, labels: data.labels === true, scan: data.scan === true };
});

/** Where a shop's Customers tab goes: its own page, or the form that adds the shop. */
export const customersHref = (shop: Shop) => (shop.org ? `/account/organizations/${shop.org.id}` : "/account/organizations/new");

/** Says "customer" to a shop, for a server component (useSay, for a client one). */
export async function loadSay(): Promise<(text: string) => string> {
  const shop = (await loadShop()) !== null;
  return (text) => sayFor(shop, text);
}
