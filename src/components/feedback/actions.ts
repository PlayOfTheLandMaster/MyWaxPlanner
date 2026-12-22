"use server";

import { createClient } from "@/lib/supabase/server";
import { readFeedback } from "@/lib/app-feedback/pages";

export type FeedbackState = { error?: string; sent?: boolean };

/** Saves what someone wrote at the foot of a page. The database fills in who and when. */
export async function sendFeedback(form: FormData): Promise<FeedbackState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: "You are signed out. Sign in again to send this." };
  const r = readFeedback(form);
  if ("error" in r) return { error: r.error };
  // No .select(): only an admin may read the list back.
  const { error } = await supabase.from("app_feedback").insert(r);
  return error ? { error: `Not sent: ${error.message}` } : { sent: true };
}
