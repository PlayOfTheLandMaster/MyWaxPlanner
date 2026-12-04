"use server";

import { createClient } from "@/lib/supabase/server";
import { isOpenMeteo, placeKey } from "@/lib/weather/forecast";

/**
 * The forecast the skier's device fetched from Open-Meteo, handed to the
 * server and kept for this account for an hour. The address must be the one
 * the server would have asked, and the reply must have the shape it reads and
 * be for that place; anything else is refused. Returns whether it was kept.
 */
export async function saveDeviceForecast(address: string, reply: unknown): Promise<boolean> {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return false;
  }
  if (url.origin !== "https://api.open-meteo.com" || url.pathname !== "/v1/forecast") return false;
  const lat = Number(url.searchParams.get("latitude"));
  const lon = Number(url.searchParams.get("longitude"));
  const elevRaw = url.searchParams.get("elevation");
  const elev = elevRaw === null ? null : Number(elevRaw);
  const pastDays = Number(url.searchParams.get("past_days"));
  if (![lat, lon, pastDays].every(Number.isFinite) || (elev !== null && !Number.isFinite(elev))) return false;
  if (pastDays < 0 || pastDays > 92 || !isOpenMeteo(reply)) return false;
  // The reply names the grid point it used; it must be near the place asked for.
  const r = reply as unknown as { latitude?: number; longitude?: number };
  if (typeof r.latitude === "number" && Math.abs(r.latitude - lat) > 0.5) return false;
  if (typeof r.longitude === "number" && Math.abs(r.longitude - lon) > 0.5) return false;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return false;
  const { error } = await supabase
    .from("device_forecasts")
    .upsert({ user_id: auth.user.id, place: placeKey({ latitude: lat, longitude: lon, elevation_m: elev }), past_days: pastDays, data: reply, fetched_at: new Date().toISOString() });
  return !error;
}
