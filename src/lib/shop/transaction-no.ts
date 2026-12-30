import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { readerTimeZone } from "@/lib/reader-zone";
import { allowed, clashing, clashWords } from "./same-number";

export type SameNumber = { error: string; /** Set when Use it anyway may be offered: the number asked about. */ sameNumber?: string };

/** Why this Transaction number is not saved yet: another customer's wax job has it, whatever its capitals. Null to go ahead. */
export async function numberInUse(
  supabase: SupabaseClient,
  value: string | null,
  mine: { jobId: string | null; skierId: string | null },
  given: FormDataEntryValue | null,
): Promise<SameNumber | null> {
  if (!value || allowed(value, given)) return null;
  const { data, error } = await supabase
    .from("wax_sessions")
    .select("id, skier_id, occurred_at, waxed_at, skier:skiers (name)")
    // The wildcards are plain characters here.
    .ilike("transaction_no", value.replace(/[\\%_]/g, "\\$&"));
  if (error) return { error: `Could not check the Transaction number: ${error.message}` };
  const jobs = (data ?? []).map((r) => ({
    id: r.id as string,
    skier_id: r.skier_id as string | null,
    name: (r.skier as unknown as { name: string } | null)?.name ?? null,
    at: (r.waxed_at ?? r.occurred_at) as string,
  }));
  const other = clashing(jobs, mine);
  return other ? { error: clashWords(value, other, await readerTimeZone()), sameNumber: value } : null;
}
