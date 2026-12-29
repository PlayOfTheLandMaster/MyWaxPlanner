import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { readerTimeZone } from "@/lib/reader-zone";
import { countWaxes, type CatalogueWax, type Source, type SourceCheck, type WaxCounts } from "./sources";

const PAGE = 1000; // PostgREST returns at most this many rows a request; the shared list is longer.

/** Today for the reader, "2026-12-29". */
export async function readerDate(): Promise<string> {
  return new Intl.DateTimeFormat("en-CA", { timeZone: await readerTimeZone(), year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

/** Every source with its checks, newest first. Row Level Security shows them to an admin only. */
export async function loadSources(supabase: SupabaseClient): Promise<Source[]> {
  const { data, error } = await supabase
    .from("external_sources")
    .select("id, kind, name, brand_id, urls, gives, rules, notes, checks:source_checks (id, checked_on, changes, created_at)")
    .order("name")
    .order("checked_on", { referencedTable: "source_checks", ascending: false })
    .order("created_at", { referencedTable: "source_checks", ascending: false });
  if (error) throw new Error(`The sources could not be loaded: ${error.message}`);
  const rows = (data ?? []) as unknown as (Omit<Source, "checks"> & { checks: SourceCheck[] })[];
  return rows.sort((a, b) => a.name.localeCompare(b.name));
}

/** Live counts by maker, and any maker with shared waxes that no source is recorded for. */
export async function loadWaxCounts(supabase: SupabaseClient, sources: Source[]): Promise<{ counts: Map<string, WaxCounts>; unrecorded: string[] }> {
  const waxes: CatalogueWax[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("products")
      .select("brand_id, category, category_group, form, published_temp_min_c, published_temp_max_c, temp_min_c, temp_max_c, iron_temp_c, snow_types")
      .is("created_by", null)
      .eq("active", true)
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`The waxes could not be counted: ${error.message}`);
    waxes.push(...((data ?? []) as CatalogueWax[]));
    if ((data ?? []).length < PAGE) break;
  }
  const counts = countWaxes(waxes);
  const known = new Set(sources.map((s) => s.brand_id));
  const loose = [...counts.keys()].filter((id) => !known.has(id));
  if (!loose.length) return { counts, unrecorded: [] };
  const { data, error } = await supabase.from("brands").select("name").in("id", loose).order("name");
  if (error) throw new Error(`The makers could not be loaded: ${error.message}`);
  return { counts, unrecorded: (data ?? []).map((b) => b.name as string) };
}
