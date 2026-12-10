"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/**
 * A new feedback link for this wax job's skier: any open link for the job is
 * closed first, so only the newest works. The database refuses one for a
 * skier without the consent tick, or for a job that is not theirs.
 */
export async function requestFeedback(sessionId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) redirect("/login");
  const { data: s, error } = await supabase.from("wax_sessions").select("id, skier_id").eq("id", sessionId).maybeSingle();
  if (error || !s) return "That wax job is no longer on your account.";
  if (!s.skier_id) return "Feedback links are for your skiers, not for your own skis.";
  const now = new Date().toISOString();
  const { error: closeError } = await supabase
    .from("feedback_requests")
    .update({ expires_at: now })
    .eq("session_id", sessionId)
    .is("used_at", null)
    .gt("expires_at", now);
  if (closeError) return `Could not make a link: ${closeError.message}`;
  const { error: addError } = await supabase.from("feedback_requests").insert({ session_id: sessionId, skier_id: s.skier_id });
  if (addError) {
    return addError.code === "42501"
      ? "Tick “May be asked for feedback” on the skier's page first."
      : `Could not make a link: ${addError.message}`;
  }
  refresh();
  return null;
}
