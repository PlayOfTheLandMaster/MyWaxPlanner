import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { dayIn } from "@/lib/venues/today";
import { dayRows, jobDays, type DayAnswer, type DayJob, type DayRequest, type DayRow } from "./day";

/**
 * Everything the trip's feedback page and its action need, read once under
 * RLS: the trip's jobs, their links and answers, which skiers agreed to be
 * asked, and who is in the organization picked. Throws on a failed read: the
 * page is about these rows, and a failure must not look like "nobody".
 */
export async function loadTripFeedback(supabase: SupabaseClient, tripId: string, day: string | null, org: string | null, timeZone: string) {
  const jobs = await supabase.from("wax_sessions").select("id, skier_id, occurred_at, waxed_at, awaiting_ski").eq("trip_id", tripId);
  if (jobs.error) throw new Error(`Could not read the trip's wax jobs: ${jobs.error.message}`);
  const list = (jobs.data ?? []) as DayJob[];
  const dayOf = (iso: string) => dayIn(new Date(iso), timeZone);
  const days = jobDays(list, dayOf);
  const picked = day && days.includes(day) ? day : (days.at(-1) ?? null);
  // Only the picked day's jobs are asked about, so the lists stay short however long the trip.
  const onDay = list.filter((j) => picked && dayOf(j.occurred_at) === picked);
  const ids = onDay.map((j) => j.id);
  const skierIds = [...new Set(onDay.map((j) => j.skier_id).filter((k): k is string => Boolean(k)))];
  const [requests, answers, skiers, members] = await Promise.all([
    ids.length
      ? supabase.from("feedback_requests").select("session_id, token, created_at, expires_at, used_at").in("session_id", ids)
      : null,
    ids.length ? supabase.from("feedback_responses").select("session_id, glide, grip, comment, created_at").in("session_id", ids) : null,
    skierIds.length ? supabase.from("skiers").select("id, feedback_consent").in("id", skierIds) : null,
    skierIds.length ? supabase.from("skier_organizations").select("skier_id, organization_id").in("skier_id", skierIds) : null,
  ]);
  for (const r of [requests, answers, skiers, members]) if (r?.error) throw new Error(`Could not read the feedback: ${r.error.message}`);
  const consent = new Map(((skiers?.data ?? []) as { id: string; feedback_consent: boolean }[]).map((k) => [k.id, k.feedback_consent]));
  const membership = (members?.data ?? []) as { skier_id: string; organization_id: string }[];
  const orgIds = [...new Set(membership.map((m) => m.organization_id))];
  const pickedOrg = org && orgIds.includes(org) ? org : null;
  const rows: DayRow[] = picked
    ? dayRows({
        jobs: onDay,
        requests: (requests?.data ?? []) as DayRequest[],
        answers: (answers?.data ?? []) as DayAnswer[],
        day: picked,
        dayOf,
        consent: (k) => consent.get(k) ?? false,
        inOrg: pickedOrg ? (k) => membership.some((m) => m.skier_id === k && m.organization_id === pickedOrg) : null,
        now: new Date(),
      })
    : [];
  return { days, day: picked, orgIds, org: pickedOrg, rows };
}
