"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { readMembership, readOrganization } from "@/lib/organizations/vocab";
import { safeBack } from "@/lib/nav/trail";

export type OrgFormState = { error?: string; saved?: boolean };

async function signedIn() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  return supabase;
}

const duplicate = (name: string) => `You already have an organization called ${name}.`;

export async function createOrganization(_prev: OrgFormState, form: FormData): Promise<OrgFormState> {
  const supabase = await signedIn();
  const r = readOrganization(form);
  if ("error" in r) return { error: r.error };
  const { data, error } = await supabase.from("organizations").insert(r).select("id").single();
  if (error) return { error: error.code === "23505" ? duplicate(r.name) : `Could not add: ${error.message}` };
  revalidatePath("/account", "layout");
  redirect(`/account/organizations/${data.id}?saved=new`);
}

export async function updateOrganization(id: string, _prev: OrgFormState, form: FormData): Promise<OrgFormState> {
  const supabase = await signedIn();
  const r = readOrganization(form);
  if ("error" in r) return { error: r.error };
  // RLS may refuse with no error (204, no rows), so a row must come back.
  const { data, error } = await supabase.from("organizations").update(r).eq("id", id).select("id");
  if (error) return { error: error.code === "23505" ? duplicate(r.name) : `Could not save: ${error.message}` };
  if (!data?.length) return { error: "Could not save. Reload the page and try again." };
  revalidatePath("/account", "layout");
  return { saved: true };
}

/** Archived, never deleted: past trips and wax jobs keep its name. */
export async function setArchived(id: string, archived: boolean) {
  const supabase = await signedIn();
  const { data, error } = await supabase
    .from("organizations")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id");
  if (error || !data?.length) throw new Error(`Could not ${archived ? "archive" : "restore"} the organization: ${error?.message ?? "no change"}`);
  revalidatePath("/account", "layout");
  redirect(archived ? "/account/organizations?archived=1" : `/account/organizations/${id}`);
}

/** Adds the ticked skiers, each with the role and group chosen once for all of them. */
export async function addMembers(organizationId: string, form: FormData) {
  const supabase = await signedIn();
  const skiers = form.getAll("skier").map(String).filter(Boolean);
  if (skiers.length === 0) redirect(`/account/organizations/${organizationId}?added=0`);
  const m = readMembership(form);
  const { error } = await supabase
    .from("skier_organizations")
    .upsert(
      skiers.map((skier_id) => ({ skier_id, organization_id: organizationId, ...m })),
      { onConflict: "skier_id,organization_id", ignoreDuplicates: true },
    );
  if (error) throw new Error(`Could not add the skiers: ${error.message}`);
  revalidatePath("/account", "layout");
  redirect(`/account/organizations/${organizationId}?added=${skiers.length}`);
}

/** From a skier's page: put this skier in one organization. */
export async function joinOrganization(skierId: string, form: FormData) {
  const supabase = await signedIn();
  const organizationId = String(form.get("organization_id") ?? "");
  if (!organizationId) redirect(`/account/skiers/${skierId}`);
  const { error } = await supabase
    .from("skier_organizations")
    .upsert({ skier_id: skierId, organization_id: organizationId, ...readMembership(form) }, { onConflict: "skier_id,organization_id" });
  if (error) throw new Error(`Could not add to the organization: ${error.message}`);
  revalidatePath("/account", "layout");
  redirect(`/account/skiers/${skierId}#organizations`);
}

/** A member's role and group. `back` is where the row was edited (the organization's page or the skier's). */
export async function updateMember(organizationId: string, skierId: string, form: FormData) {
  const supabase = await signedIn();
  const { data, error } = await supabase
    .from("skier_organizations")
    .update(readMembership(form))
    .eq("organization_id", organizationId)
    .eq("skier_id", skierId)
    .select("skier_id");
  if (error || !data?.length) throw new Error(`Could not save: ${error?.message ?? "no change"}`);
  revalidatePath("/account", "layout");
  redirect(safeBack(form.get("back"), `/account/organizations/${organizationId}`));
}

export async function removeMember(organizationId: string, skierId: string, back: "organization" | "skier") {
  const supabase = await signedIn();
  const { error } = await supabase.from("skier_organizations").delete().eq("organization_id", organizationId).eq("skier_id", skierId);
  if (error) throw new Error(`Could not remove: ${error.message}`);
  revalidatePath("/account", "layout");
  redirect(back === "skier" ? `/account/skiers/${skierId}#organizations` : `/account/organizations/${organizationId}`);
}
