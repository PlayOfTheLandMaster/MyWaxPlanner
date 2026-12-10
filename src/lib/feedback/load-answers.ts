import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { latestAnswers, type SkierAnswer } from "./answers";

/**
 * Every answer the account has had, as each job's latest. Read whole rather
 * than by the jobs listed: it is a short table (one row per answered link),
 * and a list of job ids in the address would not be. A failed read leaves the
 * columns empty rather than the page down: History is about the jobs.
 */
export async function loadAnswers(supabase: SupabaseClient): Promise<Map<string, SkierAnswer>> {
  const { data, error } = await supabase.from("feedback_responses").select("session_id, glide, grip, comment, created_at");
  if (error) return new Map();
  return latestAnswers((data ?? []) as Parameters<typeof latestAnswers>[0]);
}
