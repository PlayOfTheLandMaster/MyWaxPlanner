import "server-only";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/auth/current-user";
import { feedbackLinkOn } from "./link";

/** Whether the signed-in person sees the feedback link. A failed read hides it: a page never breaks for this. */
export async function loadFeedbackLink(): Promise<boolean> {
  if (!(await currentUser())) return false;
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("feedback_link").maybeSingle();
  return !error && !!data && feedbackLinkOn(data.feedback_link);
}
