import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { allRows } from "@/lib/supabase/all-rows";
import { RATING_COLUMNS, num, type LabelRating } from "@/lib/labels/rating";
import { latestAnswers, type SkierAnswer } from "./answers";

/**
 * Every answer the account has had, as each job's latest. Read whole rather
 * than by the jobs listed: it is a short table (one row per answered link),
 * and a list of job ids in the address would not be. A failed read leaves the
 * columns empty rather than the page down: History is about the jobs. `must`, when
 * the list is filtered by them (Rated): then a failed read is an error, or it would
 * say nobody has rated.
 */
export async function loadAnswers(supabase: SupabaseClient, must = false): Promise<Map<string, SkierAnswer>> {
  const [links, labels] = await Promise.all([
    allRows<Parameters<typeof latestAnswers>[0][number]>((a, b) =>
      supabase.from("feedback_responses").select("session_id, glide, grip, comment, created_at").order("id").range(a, b),
    ),
    // A shop's customer rates by scanning the label, once.
    allRows<LabelRating & { session_id: string }>((a, b) => supabase.from("label_ratings").select(`session_id, ${RATING_COLUMNS}`).order("session_id").range(a, b)),
  ]);
  const failed = links.error ?? labels.error;
  if (must && failed) throw new Error(`Could not read the ratings: ${failed.message}`);
  const answers = latestAnswers(links.data ?? []);
  for (const r of labels.data ?? []) {
    answers.set(r.session_id, { glide: r.glide, grip: r.grip, comment: r.comment, place: r.place, snow: num(r.snow_temp_c), air: num(r.air_temp_c) });
  }
  return answers;
}
