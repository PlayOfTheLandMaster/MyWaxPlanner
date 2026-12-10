"use server";

import { createPublicClient } from "@/lib/supabase/server";
import { isToken, readFeedback } from "@/lib/feedback/links";

// The skier's page has no session: both actions call the database's own
// security definer functions as anon, which check the token themselves and
// touch only that one job and skier. These are the only writes it can make.

export type SendState = { error?: string; sent?: boolean; closed?: "used" | "expired" | "missing" };

export async function sendFeedback(token: string, hasGrip: boolean, _prev: SendState, form: FormData): Promise<SendState> {
  if (!isToken(token)) return { closed: "missing" };
  const r = readFeedback(form, hasGrip);
  if ("error" in r) return { error: r.error };
  const { data, error } = await createPublicClient().rpc("submit_feedback", {
    p_token: token,
    p_glide: r.glide,
    p_grip: r.grip,
    p_comment: r.comment,
  });
  if (error) return { error: "Could not send it. Check the connection and try again." };
  if (data === "saved") return { sent: true };
  if (data === "used" || data === "expired" || data === "missing") return { closed: data };
  return { error: "Something in the answer could not be read. Choose the numbers again and send." };
}

export type StopState = { stopped?: boolean; error?: string };

export async function stopRequests(token: string): Promise<StopState> {
  if (!isToken(token)) return { error: "This link is not valid." };
  const { data, error } = await createPublicClient().rpc("feedback_opt_out", { p_token: token });
  if (error || data !== "stopped") return { error: "Could not do that. Check the connection and try again." };
  return { stopped: true };
}
