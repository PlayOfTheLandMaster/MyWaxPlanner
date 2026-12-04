import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isOpenMeteo, type OpenMeteo } from "./forecast";

// A forecast the skier's own device fetched from Open-Meteo after the server
// was refused (the owner's choice of fix, migration 20261243000000). Kept per
// account for an hour; only ever used for the account that sent it.

const FRESH_MS = 60 * 60 * 1000;

/** The account's device copy for this place, if it is fresh and reaches far enough back. */
export async function readDeviceForecast(place: string, pastDays: number): Promise<OpenMeteo | null> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("device_forecasts").select("data, past_days, fetched_at").eq("place", place).maybeSingle();
    if (!data || Date.now() - Date.parse(data.fetched_at as string) > FRESH_MS) return null;
    if ((data.past_days as number) < Math.ceil(pastDays)) return null;
    return isOpenMeteo(data.data) ? data.data : null;
  } catch {
    // No signed-in request here (a scheduled job): simply no device copy.
    return null;
  }
}
