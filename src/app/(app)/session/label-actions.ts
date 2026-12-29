"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { readerTimeZone } from "@/lib/reader-zone";
import { readInitials } from "@/lib/labels/view";

export type LabelFormState = { error?: string; saved?: boolean };

/** Makes this wax job's ski label, or changes its shop, initials or privacy. The code never changes, so a printed label keeps working. */
export async function saveLabel(sessionId: string, code: string | null, _prev: LabelFormState, form: FormData): Promise<LabelFormState> {
  const supabase = await createClient();
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) redirect("/login");
  const initials = readInitials(String(form.get("initials") ?? ""));
  if (!initials) return { error: "Enter the skier's initials, for example AS." };
  const organization_id = String(form.get("organization_id") ?? "");
  if (!organization_id) return { error: "Choose the shop." };
  const row = { organization_id, initials, wax_private: form.get("wax_private") === "on" };
  // An update RLS refuses is no error, so a row must come back.
  const { data, error } = code
    ? await supabase.from("ski_labels").update(row).eq("code", code).select("code")
    : await supabase.from("ski_labels").insert({ ...row, session_id: sessionId, time_zone: await readerTimeZone() }).select("code");
  // 23505: made a moment ago by an earlier tap; the page then shows it.
  if (error && error.code !== "23505") return { error: error.code === "WX001" ? `Not saved: ${error.message}` : "Could not save the label. Reload the page and try again." };
  if (!error && !data?.length) return { error: "Could not save the label. Reload the page and try again." };
  refresh();
  return { saved: true };
}

/** Switches a label off for good: its code is never used again. */
export async function deleteLabel(code: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("ski_labels").delete().eq("code", code).select("code");
  if (error || !data?.length) throw new Error("Could not switch the label off. Reload the page and try again.");
  refresh();
}
