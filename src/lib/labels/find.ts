import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type SkiLabel = {
  code: string;
  organization_id: string;
  initials: string;
  wax_private: boolean;
  time_zone: string;
  /** The pair's own label; null for one made for a single wax job. */
  ski_id: string | null;
};

const COLUMNS = "code, organization_id, initials, wax_private, time_zone, ski_id";

/**
 * The label a wax job's page shows and prints: the job's own, from before labels were for a pair, else its
 * pair's. `newer`: the pair was waxed again since, so a scan of its label shows that job and not this one.
 */
export async function findLabel(supabase: SupabaseClient, sessionId: string): Promise<{ label: SkiLabel | null; skiId: string | null; newer: boolean; failed: boolean }> {
  const [own, job] = await Promise.all([
    supabase.from("ski_labels").select(COLUMNS).eq("session_id", sessionId).maybeSingle(),
    supabase.from("wax_sessions").select("ski_id, waxed_at").eq("id", sessionId).maybeSingle(),
  ]);
  const skiId = (job.data?.ski_id as string | null) ?? null;
  const none = { label: null, skiId, newer: false, failed: Boolean(own.error || job.error) };
  if (own.data) return { ...none, label: own.data as SkiLabel };
  if (none.failed || !skiId) return none;
  const [pair, later] = await Promise.all([
    supabase.from("ski_labels").select(COLUMNS).eq("ski_id", skiId).maybeSingle(),
    supabase.from("wax_sessions").select("id").eq("ski_id", skiId).is("carried_from", null).gt("waxed_at", job.data!.waxed_at ?? new Date().toISOString()).limit(1),
  ]);
  return { ...none, label: (pair.data as SkiLabel | null) ?? null, newer: Boolean(later.data?.length), failed: Boolean(pair.error) };
}
