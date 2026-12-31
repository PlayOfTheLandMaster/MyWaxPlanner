import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { forecastable, loadVenues } from "@/lib/venues/load";
import { loadTodayVenue } from "@/lib/venues/today-load";
import { forecastFor } from "./window";

/**
 * The forecast for the next two hours at Today's location, as Today shows it;
 * null with no location. A shop's is where Today's wax was last chosen for, or its home.
 */
export const loadForecastNow = cache(async () => {
  const supabase = await createClient();
  const [venues, today] = await Promise.all([loadVenues(supabase), loadTodayVenue(supabase)]);
  const venue = venues.filter(forecastable).find((v) => v.id === today.id);
  return venue ? { venue, ...(await forecastFor(venue, { hours: 2 })) } : null;
});
