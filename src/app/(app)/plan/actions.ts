"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { HUMIDITY_BANDS, SNOW_TYPES } from "@/lib/catalogue/vocab";
import { SKIES, TRACKS } from "@/lib/history/vocab";
import { encodeDraft, type DraftConditions } from "@/lib/plan/draft";

export type ConditionsFormState = { error?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function num(form: FormData, key: string, min: number, max: number): number | null {
  const raw = String(form.get(key) ?? "").trim().replace(",", ".").replace(/[−–]/g, "-");
  if (raw === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < min || n > max) throw new RangeError(key);
  return Math.round(n * 10) / 10;
}

const oneOf = <T extends string>(list: readonly T[], v: FormDataEntryValue | null): T | null =>
  typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T) : null;

/**
 * Step 1 of a plan: the venue's forecast for the session window, with
 * whatever the skier corrected after looking at the snow. Nothing is saved
 * yet: the conditions travel to step 2 in the address and are saved only
 * when the skier taps "Use this plan", so trying plans leaves nothing behind.
 */
export async function saveConditions(_prev: ConditionsFormState, form: FormData): Promise<ConditionsFormState> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  const venueId = String(form.get("venue_id") ?? "");
  const startIso = String(form.get("start_iso") ?? "");
  if (!UUID.test(venueId) || Number.isNaN(Date.parse(startIso))) {
    return { error: "The forecast could not be read. Reload the page and try again." };
  }

  let row: DraftConditions;
  try {
    const snowTemp = num(form, "snow_temp_c", -40, 0);
    row = {
      venue_id: venueId,
      observed_at: startIso,
      air_temp_c: num(form, "air_temp_c", -60, 40),
      air_temp_min_c: num(form, "air_temp_min_c", -60, 40),
      air_temp_max_c: num(form, "air_temp_max_c", -60, 40),
      overnight_low_c: num(form, "overnight_low_c", -60, 40),
      snow_temp_c: snowTemp,
      // Measured only when Today's Skiing Conditions hold a reading the skier
      // typed (SnowCheck.measured). Comparing with this window's estimate was
      // wrong: Today's estimate is for the next two hours, the plan's for its
      // own window, so an untouched estimate could pass for a reading.
      snow_temp_estimated: form.get("snow_temp_measured") !== "1",
      air_rh_pct: num(form, "air_rh_pct", 0, 100),
      snow_humidity_band: oneOf(HUMIDITY_BANDS, form.get("snow_humidity_band")),
      snow_type: oneOf(SNOW_TYPES, form.get("snow_type")),
      new_snow_cm: num(form, "new_snow_cm", 0, 300),
      sky: oneOf(SKIES, form.get("sky")),
      wind_kmh: num(form, "wind_kmh", 0, 300),
      track: oneOf(TRACKS, form.get("track")),
      notes: String(form.get("window") ?? "").slice(0, 200) || null,
    };
  } catch (e) {
    if (e instanceof RangeError) {
      return {
        error:
          e.message === "snow_temp_c"
            ? "Snow temperature is 0 °C or colder, for example −6."
            : "One of the numbers is out of range. Reload the forecast and try again.",
      };
    }
    throw e;
  }

  redirect(`/plan/draft?c=${encodeDraft(row)}`);
}
