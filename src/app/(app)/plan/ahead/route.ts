import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { forecastable, loadVenues } from "@/lib/venues/load";
import { loadTodayVenue } from "@/lib/venues/today-load";
import { forecastFor } from "@/lib/weather/window";
import { draftFromWindow } from "@/lib/history/record";
import { encodeDraft } from "@/lib/plan/draft";
import { AHEAD_TIME, readAheadDay } from "@/lib/plan/ski-day";

/**
 * Start a wax session for a later day (the owner's idea, 19 December 2026):
 * Today's day chips link here, and this sends the skier straight to the
 * planner's skis screen with that day's forecast, as Today's own button does
 * for today. A later day's snow is the forecast's estimate, so nothing waits
 * for Today's Skiing Conditions; "← Change conditions" there adjusts it.
 *
 * A route handler, not a page: its redirect is an HTTP one. A redirect from
 * inside a streamed page still drew that page on the owner's iPad.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  // A relative Location: the browser resolves it against the address it used, whatever the server thinks its own is.
  const to = (path: string) => new Response(null, { status: 307, headers: { Location: path } });
  const supabase = await createClient();
  const [venues, today] = await Promise.all([loadVenues(supabase), loadTodayVenue(supabase)]);
  const venue = venues.filter(forecastable).find((v) => v.id === url.searchParams.get("venue"));
  const day = readAheadDay(url.searchParams.get("date"), today.day);
  // Anything not understood goes to the planner's first screen, where the day and place can be chosen by hand.
  if (!venue || !day) return to(venue ? `/plan/start?venue=${venue.id}` : "/plan/start");
  const result = await forecastFor(venue, { date: day, time: AHEAD_TIME, hours: 4 });
  if (!result.window) return to(`/plan/start?venue=${venue.id}&date=${day}&time=${AHEAD_TIME}&hours=4`);
  return to(`/plan/draft?c=${encodeDraft(draftFromWindow(result.window))}`);
}
