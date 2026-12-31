import "server-only";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { readerTimeZone } from "@/lib/reader-zone";
import { dayIn } from "@/lib/venues/today";
import { readTech, TECH_COOKIE, type Tech } from "./tech";

export type StaffRow = Tech & { role: string };

/** The shop's staff, and who is picked on this device today. `failed`: the list could not be read, which is not the same as no staff. */
export async function loadTech(supabase: SupabaseClient, org: string): Promise<{ staff: StaffRow[]; tech: StaffRow | null; failed: boolean }> {
  const [{ data, error }, jar, tz] = await Promise.all([supabase.from("organization_staff").select("id, name, role").eq("organization_id", org).order("name"), cookies(), readerTimeZone()]);
  if (error) console.error(`Could not read the staff: ${error.message}`);
  const staff = (data ?? []) as StaffRow[];
  return { staff, tech: readTech(jar.get(TECH_COOKIE)?.value, dayIn(new Date(), tz), org, staff), failed: Boolean(error) };
}
