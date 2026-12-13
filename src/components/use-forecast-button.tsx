"use client";

import { useActionState } from "react";
import { saveSnowCheck, type SnowCheckState } from "@/app/(app)/snow-actions";
import type { SnowInitial } from "./snow-check-form";
import { btn } from "@/components/ui";

/**
 * "Use these" (the UX plan, 3.1; the audit's H11): saves the forecast's
 * estimate as Today's Skiing Conditions in one tap, through the same action
 * as the full form, so the main button is ready without opening the card.
 * The estimate is sent as the estimate too, so the save is marked as not
 * measured and waxes are matched on air, as an unchanged form would be.
 */
export function UseForecastButton({ venueId, day, forecast }: { venueId: string; day: string; forecast: SnowInitial }) {
  const [state, action, pending] = useActionState<SnowCheckState, FormData>(saveSnowCheck, {});
  return (
    <form action={action} className="flex flex-col gap-1 px-4 py-3">
      <input type="hidden" name="venue_id" value={venueId} />
      <input type="hidden" name="day" value={day} />
      <input type="hidden" name="snow_temp_estimate" value={forecast.snow_temp_c} />
      <input type="hidden" name="snow_temp_c" value={forecast.snow_temp_c} />
      <input type="hidden" name="snow_humidity_band" value={forecast.snow_humidity_band} />
      <input type="hidden" name="snow_type" value={forecast.snow_type} />
      <input type="hidden" name="track" value="" />
      <button type="submit" disabled={pending} className={`${btn} w-full`}>
        {pending ? "Saving…" : "Use these"}
      </button>
      <p className="text-center text-sm text-muted">Or tap Today&apos;s Skiing Conditions above to change them first.</p>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
    </form>
  );
}
