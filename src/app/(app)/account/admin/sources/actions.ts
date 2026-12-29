"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { readerDate } from "@/lib/sources/load";
import { readCheck, readSource } from "@/lib/sources/sources";

/** `typed` is what was sent, put back after a refusal: React empties a form once its action ends. */
export type SourceState = { error?: string; typed?: Record<string, string> };

const refused = (error: string, f: FormData): SourceState => ({
  error,
  typed: Object.fromEntries([...f.entries()].filter((e): e is [string, string] => typeof e[1] === "string")),
});

const refreshed = (id: string) => {
  revalidatePath(`/account/admin/sources/${id}`);
  revalidatePath("/account/admin/sources");
  revalidatePath("/account/admin");
};

/** Saves a source's links and notes. Row Level Security refuses anyone but an admin, by touching no rows. */
export async function saveSource(id: string, _: SourceState, f: FormData): Promise<SourceState> {
  const read = readSource(f);
  if ("error" in read) return refused(read.error, f);
  const supabase = await createClient();
  const { data, error } = await supabase.from("external_sources").update(read.edit).eq("id", id).select("id");
  if (error || !data?.length) return refused(`Could not save${error ? `: ${error.message}` : ". Reload the page and try again."}`, f);
  refreshed(id);
  return {};
}

export async function addCheck(id: string, _: SourceState, f: FormData): Promise<SourceState> {
  const read = readCheck(f, await readerDate());
  if ("error" in read) return refused(read.error, f);
  const supabase = await createClient();
  const { error } = await supabase.from("source_checks").insert({ source_id: id, ...read });
  if (error) return refused(`Could not save the check: ${error.message}`, f);
  refreshed(id);
  return {};
}

export async function deleteCheck(id: string, sourceId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("source_checks").delete().eq("id", id);
  if (error) throw new Error(`Could not delete the check: ${error.message}`);
  refreshed(sourceId);
}
