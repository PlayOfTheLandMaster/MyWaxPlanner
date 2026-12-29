"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { readBody, type Body } from "@/lib/skiers/body";
import { customersHref, loadShop } from "@/lib/shop/load";
import { displayName, readName } from "@/lib/profile/name";
import { safeBack } from "@/lib/nav/trail";
import { looksLikeEmail } from "@/lib/organizations/vocab";

export type SkierFormState = { error?: string; added?: string };

async function signedIn() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  return { supabase, userId: data.user.id };
}

type Contact = {
  first_name: string;
  last_name: string;
  contact_email: string | null;
  contact_phone: string | null;
  usual_technique: "classic" | "skate" | null;
  feedback_consent: boolean;
};

function read(form: FormData): ({ name: string; notes: string | null } & Body & Contact) | { error: string } {
  // Saved as one name, "Anna S.", so every screen that names a skier shows the initial.
  // The whole last name is kept beside it (Quick entry's columns), not shown.
  const parts = readName(form);
  if ("error" in parts) return { error: parts.error.replace("your", "the skier's") };
  const name = displayName(parts.first_name, parts.last_initial);
  const notes = String(form.get("notes") ?? "").trim().slice(0, 500) || null;
  const body = readBody(form);
  if ("error" in body) return body;
  const email = String(form.get("contact_email") ?? "").trim();
  if (email && (email.length > 254 || !looksLikeEmail(email))) return { error: "That email address does not look right." };
  const phone = String(form.get("contact_phone") ?? "").trim();
  if (phone.length > 40) return { error: "Keep the phone number under 40 characters." };
  const technique = String(form.get("usual_technique") ?? "");
  return {
    name,
    notes,
    ...body,
    first_name: parts.first_name,
    last_name: String(form.get("last_initial") ?? "").trim().replace(/\s+/g, " ").slice(0, 60),
    contact_email: email || null,
    contact_phone: phone || null,
    usual_technique: technique === "classic" || technique === "skate" ? technique : null,
    feedback_consent: form.get("feedback_consent") === "on",
  };
}

export async function addSkier(_prev: SkierFormState, form: FormData): Promise<SkierFormState> {
  const { supabase, userId } = await signedIn();
  const r = read(form);
  if ("error" in r) return { error: r.error };
  const { error } = await supabase.from("skiers").insert({ user_id: userId, ...r });
  if (error) return { error: error.code === "23505" ? `You already have a skier called ${r.name}.` : `Could not add: ${error.message}` };
  revalidatePath("/account");
  return { added: r.name };
}

export async function updateSkier(id: string, _prev: SkierFormState, form: FormData): Promise<SkierFormState> {
  const { supabase } = await signedIn();
  const r = read(form);
  if ("error" in r) return { error: r.error };
  // A name made unique by Quick entry ("Anna Sm.") is kept while the first name
  // and initial stay the same; saving would otherwise shorten it to a name taken.
  const { data: was } = await supabase.from("skiers").select("name, first_name").eq("id", id).maybeSingle();
  if (was && was.first_name === r.first_name && was.name.startsWith(r.name.slice(0, -1))) r.name = was.name;
  const { error } = await supabase.from("skiers").update(r).eq("id", id);
  if (error) return { error: error.code === "23505" ? `You already have a skier called ${r.name}.` : `Could not save: ${error.message}` };
  revalidatePath("/", "layout");
  // Back to the page the skier was opened from (the owner's request), else Account.
  redirect(safeBack(form.get("back"), "/account"));
}

/** Their skis and sessions stay, as yours. */
export async function deleteSkier(id: string) {
  const { supabase } = await signedIn();
  await supabase.from("skiers").delete().eq("id", id);
  revalidatePath("/account");
  const shop = await loadShop();
  redirect(shop ? customersHref(shop) : "/account");
}

/**
 * Sets or clears a skier's photo, or the account holder's ("me"). The photo
 * was uploaded by the browser to <user>/<skier id or "me">/<file> in the
 * private skier-photos bucket; the one it replaces is removed. RLS keeps both
 * the row and the folder to this account.
 */
export async function setSkierPhoto(who: string, path: string | null): Promise<string | null> {
  const { supabase, userId } = await signedIn();
  if (path !== null && !path.startsWith(`${userId}/${who}/`)) return "That photo is not in your folder.";
  const read = who === "me" ? supabase.from("profiles").select("photo_path").eq("id", userId) : supabase.from("skiers").select("photo_path").eq("id", who);
  const { data: row, error } = await read.maybeSingle();
  if (error || !row) return "That skier is no longer on your account.";
  const write =
    who === "me"
      ? supabase.from("profiles").update({ photo_path: path }).eq("id", userId).select("id")
      : supabase.from("skiers").update({ photo_path: path }).eq("id", who).select("id");
  const { data: saved, error: saveError } = await write;
  if (saveError) return `Could not save the photo: ${saveError.message}`;
  if (!saved?.length) return "Could not save the photo. Reload the page and try again.";
  if (row.photo_path && row.photo_path !== path) await supabase.storage.from("skier-photos").remove([row.photo_path as string]);
  revalidatePath("/", "layout");
  return null;
}
