"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { readerTimeZone } from "@/lib/reader-zone";
import { loadTripFeedback } from "@/lib/feedback/load-day";

/**
 * Make links, in one go, for a day of a trip (everyone on it, or one
 * organization's skiers): one per wax job whose skier agreed to be asked and
 * has neither answered nor an open link already. Open links are kept, so
 * pressing it twice makes no second set. The database refuses a skier without
 * consent whatever this decides.
 */
export async function makeDayLinks(tripId: string, day: string, org: string | null) {
  const supabase = await createClient();
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) redirect("/login");
  const f = await loadTripFeedback(supabase, tripId, day, org, await readerTimeZone());
  const ready = f.rows.filter((r) => r.state === "ready");
  if (ready.length) {
    const { error } = await supabase.from("feedback_requests").insert(ready.map((r) => ({ session_id: r.sessionId, skier_id: r.skierId })));
    if (error) throw new Error(`Could not make the links: ${error.message}`);
  }
  revalidatePath(`/trips/${tripId}/feedback`);
  const q = new URLSearchParams({ day: f.day ?? day, made: String(ready.length) });
  if (f.org) q.set("org", f.org);
  redirect(`/trips/${tripId}/feedback?${q}`);
}
