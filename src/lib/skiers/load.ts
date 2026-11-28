import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Body } from "./body";

/** A person whose skis this account waxes. No skier (null) means the account holder. */
export type Skier = {
  id: string;
  name: string;
  notes: string | null;
  /** <user_id>/<skier id>/<file> in the private skier-photos bucket, or null. */
  photo_path?: string | null;
  /** A short-lived link to that photo, when the context signed one (SkierContext). */
  photo_url?: string | null;
} & Body;

export const ME = "Me";

export async function loadSkiers(supabase: SupabaseClient): Promise<Skier[]> {
  const { data, error } = await supabase.from("skiers").select("id, name, notes, photo_path, birth_year, birth_month, weight_kg").order("name");
  if (error) throw new Error(`Could not read your skiers: ${error.message}`);
  return (data ?? []) as Skier[];
}

/** Short-lived links to skier photos, by storage key. Private bucket, so each is signed. */
export async function skierPhotoUrls(supabase: SupabaseClient, paths: (string | null | undefined)[]): Promise<Map<string, string>> {
  const keys = [...new Set(paths.filter((p): p is string => Boolean(p)))];
  if (keys.length === 0) return new Map();
  const { data } = await supabase.storage.from("skier-photos").createSignedUrls(keys, 3600);
  return new Map((data ?? []).filter((d) => d.path && d.signedUrl).map((d) => [d.path as string, d.signedUrl as string]));
}
