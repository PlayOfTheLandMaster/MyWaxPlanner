"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { readMembership, readOrganization, readStaff } from "@/lib/organizations/vocab";
import { safeBack } from "@/lib/nav/trail";
import { readNumber } from "@/lib/labels/shop-jobs";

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
  // Today and the Customers tab name a shop, so every screen.
  revalidatePath("/", "layout");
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
  revalidatePath("/", "layout");
  return { saved: true };
}

/** Archived first, always: only an archived one can be deleted (deleteOrganization). */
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

/**
 * Deletes an archived organization: who was in it and its staff go with it,
 * its skiers, wax jobs and trips stay. The archived test is the database's
 * rule too; a refusal there is no error, so a row must come back.
 */
export async function deleteOrganization(id: string) {
  const supabase = await signedIn();
  const { data, error } = await supabase.from("organizations").delete().eq("id", id).not("archived_at", "is", null).select("user_id");
  if (error || !data?.length) throw new Error(`Could not delete the organization: ${error?.message ?? "it is not archived, its plan is still being paid for, or it is already gone"}`);
  // Then its logo, which anyone with the address could open. The whole folder:
  // a replaced logo whose removal failed would be in it too.
  const folder = `${data[0].user_id}/${id}`;
  const logos = supabase.storage.from("org-logos");
  const { data: files, error: listError } = await logos.list(folder);
  const paths = (files ?? []).map((f) => `${folder}/${f.name}`);
  const removed = paths.length > 0 ? await logos.remove(paths) : null;
  const left = Boolean(listError || removed?.error || (removed && removed.data.length < paths.length));
  if (left) console.error(`Organization ${id} was deleted, but its logo was not: ${(listError ?? removed?.error)?.message ?? "refused"}`);
  // Trips, History's filter and Team all name organizations.
  revalidatePath("/", "layout");
  redirect(`/account/organizations?deleted=${left ? "logo" : "1"}`);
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
  // The box is there only for an account that makes ski labels, and stops at the longest allowed.
  const customer = form.has("customer_id") ? readNumber(form.get("customer_id"), "Customer ID") : null;
  if (customer && "error" in customer) throw new Error(customer.error);
  const { data, error } = await supabase
    .from("skier_organizations")
    .update({ ...readMembership(form), ...(customer && { customer_id: customer.value }) })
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

// Staff: people who wax for the organization but are not its skiers.

export type StaffFormState = { error?: string; added?: string; saved?: boolean };

const staffError = (code: string | undefined, message: string, name: string) =>
  code === "23505" ? `${name} is already on the staff list.` : `Could not save: ${message}`;

/** Stays on the page and empties itself, for adding several in a row. */
export async function addStaff(organizationId: string, _prev: StaffFormState, form: FormData): Promise<StaffFormState> {
  const supabase = await signedIn();
  const r = readStaff(form);
  if ("error" in r) return { error: r.error };
  const { error } = await supabase.from("organization_staff").insert({ organization_id: organizationId, ...r });
  if (error) return { error: staffError(error.code, error.message, r.name) };
  revalidatePath(`/account/organizations/${organizationId}`);
  return { added: r.name };
}

export async function updateStaff(organizationId: string, staffId: string, _prev: StaffFormState, form: FormData): Promise<StaffFormState> {
  const supabase = await signedIn();
  const r = readStaff(form);
  if ("error" in r) return { error: r.error };
  // A refused update is not an error to PostgREST: count the rows.
  const { data, error } = await supabase.from("organization_staff").update(r).eq("id", staffId).eq("organization_id", organizationId).select("id");
  if (error) return { error: staffError(error.code, error.message, r.name) };
  if (!data?.length) return { error: "That person is no longer on the staff list. Reload the page." };
  revalidatePath(`/account/organizations/${organizationId}`);
  return { saved: true };
}

/** Wax jobs that name them keep the name: Waxed by is plain text. */
export async function removeStaff(organizationId: string, staffId: string) {
  const supabase = await signedIn();
  const { error } = await supabase.from("organization_staff").delete().eq("id", staffId).eq("organization_id", organizationId);
  if (error) throw new Error(`Could not remove: ${error.message}`);
  revalidatePath(`/account/organizations/${organizationId}`);
  redirect(`/account/organizations/${organizationId}#staff`);
}

/**
 * The organization's logo, uploaded by the browser to the public org-logos
 * bucket under <user>/<organization>/; null removes it. The old file goes once
 * the new path is saved. `icon` is a shop's second picture, for small circles.
 */
export async function setOrganizationLogo(organizationId: string, which: "logo" | "icon", path: string | null): Promise<string | null> {
  const supabase = await signedIn();
  const { data: user } = await supabase.auth.getUser();
  const userId = user.user!.id;
  if (path !== null && !path.startsWith(`${userId}/${organizationId}/`)) return "That picture is not in your folder.";
  const { data: row, error } = await supabase.from("organizations").select("logo_path, icon_path").eq("id", organizationId).maybeSingle();
  if (error || !row) return "That organization is no longer on your account.";
  // The name comes from the browser: only these two columns.
  const column = which === "icon" ? "icon_path" : "logo_path";
  const was = row[column] as string | null;
  const { data: saved, error: saveError } = await supabase.from("organizations").update({ [column]: path }).eq("id", organizationId).select("id");
  if (saveError) return `Could not save the picture: ${saveError.message}`;
  if (!saved?.length) return "Could not save the picture. Reload the page and try again.";
  if (was && was !== path) await supabase.storage.from("org-logos").remove([was]);
  revalidatePath("/", "layout");
  return null;
}
