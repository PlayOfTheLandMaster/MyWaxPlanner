"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/** Deletes one message. Row Level Security refuses anyone but an admin, by touching no rows rather than by an error. */
export async function deleteFeedback(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("app_feedback").delete().eq("id", id).select("id");
  if (error) throw new Error(`Could not delete the feedback: ${error.message}`);
  if (!data?.length) {
    // Already gone (deleted on another device), or not allowed: say so only if it is still there.
    const { data: still } = await supabase.from("app_feedback").select("id").eq("id", id).maybeSingle();
    if (still) throw new Error("Could not delete the feedback.");
  }
  revalidatePath("/account/admin");
  revalidatePath("/account/admin/feedback");
}
