import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { carryRefusal, rootOf, type CarryRefusal } from "./carry";

/**
 * carryRefusal for a session, read from the database: the wax job it carries
 * on from, and every session on the same pair since that wax job.
 */
export async function loadCarryRefusal(
  supabase: SupabaseClient,
  s: { id: string; occurred_at: string; carried_from: string | null; ski_id: string | null; skier_id: string | null },
  isToday: (iso: string) => boolean,
  until?: string,
): Promise<CarryRefusal | null> {
  const rootId = rootOf(s);
  let rootAt = s.occurred_at;
  if (rootId !== s.id) {
    const { data } = await supabase.from("wax_sessions").select("occurred_at").eq("id", rootId).maybeSingle();
    if (data) rootAt = data.occurred_at as string;
  }
  let q = supabase.from("wax_sessions").select("id, occurred_at, carried_from, status").gte("occurred_at", rootAt);
  q = s.ski_id ? q.eq("ski_id", s.ski_id) : q.is("ski_id", null);
  q = s.skier_id ? q.eq("skier_id", s.skier_id) : q.is("skier_id", null);
  const { data } = await q;
  return carryRefusal(rootId, rootAt, (data ?? []) as { id: string; occurred_at: string; carried_from: string | null; status: string }[], isToday, until);
}
