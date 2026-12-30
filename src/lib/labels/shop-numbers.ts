import "server-only";
import { gripWaxed } from "@/lib/shop/grip";
import type { SupabaseClient } from "@supabase/supabase-js";

type Row = { id: string; skier_id: string | null; technique: string };

/** So many ids at a time, or the request's address grows too long. */
const CHUNK = 100;
const chunks = (ids: string[]) => Array.from({ length: Math.ceil(ids.length / CHUNK) }, (_, i) => ids.slice(i * CHUNK, (i + 1) * CHUNK));

/**
 * The Customer ID and Transaction number of the wax jobs on screen, and whether the grip was waxed, for a shop's History. Read for
 * these rows only: wax_session_list has neither, and a shop's whole customer list can pass 1,000.
 */
export async function shopNumbers(supabase: SupabaseClient, organizationId: string, rows: Row[]) {
  const skiers = [...new Set(rows.flatMap((r) => r.skier_id ?? []))];
  const [jobs, members, grips] = await Promise.all([
    Promise.all(chunks(rows.map((r) => r.id)).map((ids) => supabase.from("wax_sessions").select("id, transaction_no").in("id", ids))),
    Promise.all(
      chunks(skiers).map((ids) =>
        supabase.from("skier_organizations").select("skier_id, customer_id").eq("organization_id", organizationId).in("skier_id", ids),
      ),
    ),
    Promise.all(
      chunks(rows.map((r) => r.id)).map((ids) => supabase.from("wax_session_layers").select("session_id, zone, layer_role").eq("zone", "grip").in("session_id", ids)),
    ),
  ]);
  // Said, not shown as blanks: a missing number would read as never entered.
  const error = [...jobs, ...members, ...grips].find((r) => r.error)?.error;
  if (error) throw new Error(`Could not read your wax jobs' numbers: ${error.message}`);
  const transaction = new Map(jobs.flatMap((r) => r.data ?? []).map((j) => [j.id as string, j.transaction_no as string | null]));
  const customer = new Map(members.flatMap((r) => r.data ?? []).map((m) => [m.skier_id as string, m.customer_id as string | null]));
  const grip = Map.groupBy(grips.flatMap((r) => r.data ?? []) as { session_id: string; zone: string; layer_role: string | null }[], (l) => l.session_id);
  return (r: Row) => ({ grip_waxed: gripWaxed(r.technique, grip.get(r.id) ?? []), transaction_no: transaction.get(r.id) ?? null, customer_id: r.skier_id ? (customer.get(r.skier_id) ?? null) : null });
}
