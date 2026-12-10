"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { readTrip } from "@/lib/trips/input";
import { inGroup } from "@/lib/organizations/vocab";

export type TripFormState = { error?: string; saved?: boolean };

async function signedIn() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  return supabase;
}

export async function createTrip(_prev: TripFormState, form: FormData): Promise<TripFormState> {
  const supabase = await signedIn();
  const r = readTrip(form);
  if ("error" in r) return { error: r.error };
  const { data, error } = await supabase.from("trips").insert(r).select("id").single();
  if (error) return { error: `Could not add: ${error.message}` };
  revalidatePath("/trips");
  // Straight to adding its skiers, with its organization already chosen.
  redirect(`/trips/${data.id}?saved=new`);
}

export async function updateTrip(id: string, _prev: TripFormState, form: FormData): Promise<TripFormState> {
  const supabase = await signedIn();
  const r = readTrip(form);
  if ("error" in r) return { error: r.error };
  const { data, error } = await supabase.from("trips").update(r).eq("id", id).select("id");
  if (error) return { error: `Could not save: ${error.message}` };
  if (!data?.length) return { error: "Could not save. Reload the page and try again." };
  revalidatePath("/trips", "layout");
  return { saved: true };
}

/** Its skier list goes with it; its wax jobs are kept, on no trip. */
export async function deleteTrip(id: string) {
  const supabase = await signedIn();
  const { data, error } = await supabase.from("trips").delete().eq("id", id).select("id");
  if (error || !data?.length) throw new Error(`Could not delete the trip: ${error?.message ?? "no change"}`);
  revalidatePath("/trips", "layout");
  redirect("/trips");
}

async function addSkiers(supabase: Awaited<ReturnType<typeof signedIn>>, tripId: string, skierIds: string[]) {
  if (skierIds.length === 0) return;
  const { error } = await supabase
    .from("trip_skiers")
    .upsert(
      skierIds.map((skier_id) => ({ trip_id: tripId, skier_id })),
      { onConflict: "trip_id,skier_id", ignoreDuplicates: true },
    );
  if (error) throw new Error(`Could not add the skiers: ${error.message}`);
}

/** The ticked skiers, one by one. */
export async function addTripSkiers(tripId: string, form: FormData) {
  const supabase = await signedIn();
  const ids = form.getAll("skier").map(String).filter(Boolean);
  await addSkiers(supabase, tripId, ids);
  revalidatePath(`/trips/${tripId}`);
  redirect(`/trips/${tripId}?added=${ids.length}`);
}

/**
 * Everyone in an organization, or in one of its groups (the owner's request).
 * The pick is "<organization id>" or "<organization id>::<group>". Those
 * already on the trip are left as they are.
 */
export async function addFromOrganization(tripId: string, form: FormData) {
  const supabase = await signedIn();
  const [orgId, group] = String(form.get("from") ?? "").split("::");
  if (!orgId) redirect(`/trips/${tripId}`);
  const { data, error } = await supabase.from("skier_organizations").select("skier_id, group_label").eq("organization_id", orgId);
  if (error) throw new Error(`Could not read the organization: ${error.message}`);
  const ids = inGroup(data ?? [], group || null).map((m) => m.skier_id as string);
  const { data: already } = await supabase.from("trip_skiers").select("skier_id").eq("trip_id", tripId);
  const fresh = ids.filter((id) => !(already ?? []).some((a) => a.skier_id === id));
  await addSkiers(supabase, tripId, fresh);
  revalidatePath(`/trips/${tripId}`);
  redirect(`/trips/${tripId}?added=${fresh.length}`);
}

export async function removeTripSkier(tripId: string, skierId: string) {
  const supabase = await signedIn();
  const { error } = await supabase.from("trip_skiers").delete().eq("trip_id", tripId).eq("skier_id", skierId);
  if (error) throw new Error(`Could not remove: ${error.message}`);
  revalidatePath(`/trips/${tripId}`);
  redirect(`/trips/${tripId}`);
}
