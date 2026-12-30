import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * After a wax job is edited: a customer's rating from the label stays the job's rating. The edit form
 * carries the ratings it opened with, which may be older than the customer's, and on the full form
 * they can be changed. Only a shop's labels have such ratings, so nobody else's edit is touched.
 */
export async function keepCustomerRating(supabase: SupabaseClient, sessionId: string) {
  const [{ data: rated }, { data: job }] = await Promise.all([
    supabase.from("label_ratings").select("glide, grip").eq("session_id", sessionId).maybeSingle(),
    supabase.from("wax_sessions").select("technique").eq("id", sessionId).maybeSingle(),
  ]);
  if (!rated || !job) return;
  // The table refuses a grip rating on a skate job, which this one may have been corrected to.
  await supabase
    .from("wax_sessions")
    .update({ glide_rating: rated.glide, grip_rating: job.technique === "classic" ? rated.grip : null })
    .eq("id", sessionId);
}
