import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { allRows } from "@/lib/supabase/all-rows";
import type { Membership } from "@/lib/organizations/load";
import { contains, containing, inRange, waxedOn, wideRange, type ShopJob } from "./shop-jobs";

const COLUMNS =
  "id, occurred_at, waxed_at, awaiting_ski, technique, skier_id, ski_id, transaction_no, waxed_by, glide_rating, grip_rating, notes, expected_temp_c, hot_box, venue_label, ski:skis (name), venue:venues (name), rating:label_ratings (glide, grip, comment, skied_on, place, air_temp_c, snow_temp_c, created_at), skier:skiers (name, first_name, last_name), layers:wax_session_layers (zone, position, layer_role, custom_product, product:products (name, brand:brands (name)))";

/** Its skiers' wax jobs, and any other whose label carries its name. A later day on the same wax is not a wax job. */
async function belongs(supabase: SupabaseClient, organizationId: string, members: Membership[]) {
  const labels = await allRows<{ session_id: string | null; ski_id: string | null }>((a, b) =>
    supabase.from("ski_labels").select("session_id, ski_id").eq("organization_id", organizationId).order("code").range(a, b),
  );
  if (labels.error) throw new Error(`Could not read the labels: ${labels.error.message}`);
  const labelled = new Set(labels.data!.flatMap((l) => l.session_id ?? l.ski_id ?? []));
  const skiers = new Set(members.map((m) => m.skier_id));
  return (j: ShopJob) => labelled.has(j.id) || (j.ski_id !== null && labelled.has(j.ski_id)) || (j.skier_id !== null && skiers.has(j.skier_id));
}

/** Every wax job waxed from one day to another, both included, rated or not. */
export async function jobsBetween(supabase: SupabaseClient, organizationId: string, members: Membership[], from: string, to: string, timeZone: string): Promise<ShopJob[]> {
  const w = wideRange(from, to);
  const [mine, { data, error }] = await Promise.all([
    belongs(supabase, organizationId, members),
    allRows<ShopJob>((a, b) =>
      supabase
        .from("wax_sessions")
        .select(COLUMNS)
        .is("carried_from", null)
        // A rated job from before waxing was timed has no waxed_at; an unwaxed plan is no wax job yet.
        .or(`and(waxed_at.gte.${w.from},waxed_at.lt.${w.to}),and(waxed_at.is.null,status.eq.completed,occurred_at.gte.${w.from},occurred_at.lt.${w.to})`)
        .order("id")
        .range(a, b)
        .returns<ShopJob[]>(),
    ),
  ]);
  if (error) throw new Error(`Could not read the wax jobs: ${error.message}`);
  return data!.filter((j) => mine(j) && inRange(j, from, to, timeZone));
}

/** The customers and wax jobs a typed or scanned number names, newest first, at most `limit`. */
export async function findByNumber(supabase: SupabaseClient, organizationId: string, members: Membership[], find: string, named: ReadonlySet<string> = new Set(), limit = 50) {
  const customers = members.filter((m) => contains(m.customer_id, find) || named.has(m.skier_id)).slice(0, 100);
  const read = () => supabase.from("wax_sessions").select(COLUMNS).is("carried_from", null).order("occurred_at", { ascending: false }).limit(limit + 1);
  const [mine, byNumber, byCustomer] = await Promise.all([
    belongs(supabase, organizationId, members),
    read().ilike("transaction_no", containing(find)).returns<ShopJob[]>(),
    customers.length > 0
      ? read()
          .in(
            "skier_id",
            customers.map((m) => m.skier_id),
          )
          .returns<ShopJob[]>()
      : { data: [] as ShopJob[], error: null },
  ]);
  const error = byNumber.error ?? byCustomer.error;
  if (error) throw new Error(`Could not search the wax jobs: ${error.message}`);
  const jobs = [...new Map([...(byNumber.data ?? []), ...(byCustomer.data ?? [])].map((j) => [j.id, j])).values()]
    .filter(mine)
    .sort((a, b) => Date.parse(waxedOn(b)) - Date.parse(waxedOn(a)));
  return { customers, jobs: jobs.slice(0, limit), more: jobs.length > limit };
}
