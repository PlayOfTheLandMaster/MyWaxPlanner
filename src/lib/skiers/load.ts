import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Body } from "./body";
import { signedPhotoUrls } from "@/lib/storage/sign";

/** A person whose skis this account waxes. No skier (null) means the account holder. */
export type Skier = {
  id: string;
  name: string;
  /** Kept beside the shown name; a shop's own screens show these whole. */
  first_name?: string | null;
  last_name?: string | null;
  notes: string | null;
  /** <user_id>/<skier id>/<file> in the private skier-photos bucket, or null. */
  photo_path?: string | null;
  /** A short-lived link to that photo, when the context signed one (SkierContext). */
  photo_url?: string | null;
} & Body;

export const ME = "Me";

export async function loadSkiers(supabase: SupabaseClient): Promise<Skier[]> {
  const { data, error } = await supabase.from("skiers").select("id, name, first_name, last_name, notes, photo_path, birth_year, birth_month, weight_kg").order("name");
  if (error) throw new Error(`Could not read your skiers: ${error.message}`);
  return (data ?? []) as Skier[];
}

/** Short-lived links to skier photos, by storage key; `thumb` for a small square copy. */
export function skierPhotoUrls(supabase: SupabaseClient, paths: (string | null | undefined)[], thumb?: number): Promise<Map<string, string>> {
  return signedPhotoUrls(supabase, "skier-photos", paths, thumb);
}
