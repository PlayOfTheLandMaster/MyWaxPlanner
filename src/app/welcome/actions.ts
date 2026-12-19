"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { readWaxesFor } from "@/lib/profile/waxes-for";
import { readStyle } from "@/lib/profile/style";

/** The welcome screen's two answers, saved together; then Today. */
export async function saveWelcome(form: FormData) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  const waxesFor = readWaxesFor(form.get("waxes_for"));
  if (!waxesFor) redirect("/welcome?error=who");
  const style = readStyle(form.get("waxing_style"));
  const { data: saved, error } = await supabase
    .from("profiles")
    .update({ waxes_for: waxesFor, ...(style ? { waxing_style: style } : {}) })
    .eq("id", data.user.id)
    .select("id");
  // An update RLS refuses touches no rows and is not an error: say so rather than carry on.
  if (error || !saved?.length) redirect("/welcome?error=save");
  revalidatePath("/", "layout");
  redirect("/");
}
