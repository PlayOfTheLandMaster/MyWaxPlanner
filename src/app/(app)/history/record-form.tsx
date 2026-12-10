"use client";

import { weatherHeading } from "@/lib/weather/label";
import { DeviceForecast } from "@/components/device-forecast";
import { useRef, useState } from "react";
import type { ForecastWindow } from "@/lib/weather/forecast";
import type { FormOptions } from "@/lib/history/load";
import { ForecastCard } from "@/components/forecast-card";
import { fold } from "@/components/fold";
import { SKY_LABELS } from "@/lib/history/vocab";
import { TinBand } from "@/components/weather-fold";
import { SessionForm, type SessionInitial } from "./session-form";
import { recordForecast, type SessionFormState } from "./actions";

type Card = { window: ForecastWindow | null; error: string | null; loading: boolean; deviceUrl?: string };

/**
 * Record a wax job: the weather card above the form ("Weather at time of
 * session" for a moment past, "Forecast for the session" for one to come),
 * following the date, time and venue as they are changed. The forecast saved
 * with the session is worked out again on the server when it is saved.
 */
export function RecordForm({
  options,
  save,
  initial,
  window: first,
  error: firstError,
  deviceUrl: firstDeviceUrl,
  skiOwner,
  skiOwnerName,
  draftName,
  extraHidden,
}: {
  options: FormOptions;
  save: (prev: SessionFormState, data: FormData) => Promise<SessionFormState>;
  initial?: SessionInitial;
  window: ForecastWindow | null;
  error: string | null;
  /** Open-Meteo refused the server: the address this device should ask instead. */
  deviceUrl?: string;
  /** Whose skis the form lists, for Add a pair of skis…. */
  skiOwner: string | null;
  /** Their name, for the Skis label. */
  skiOwnerName: string;
  /** Where the unsaved draft is kept (lib/history/draft.ts). */
  draftName: string;
  /** More hidden fields: `past` for a day recorded afterwards. */
  extraHidden?: Record<string, string>;
}) {
  const [card, setCard] = useState<Card>({ window: first, error: firstError, loading: false, deviceUrl: firstDeviceUrl });
  // The last date, time and venue asked about, to ask again once this device has fetched the forecast.
  const last = useRef<{ venueId: string; at: string } | null>(null);
  const asked = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const follow = (venueId: string, at: string | null) => {
    if (timer.current) clearTimeout(timer.current);
    const n = ++asked.current;
    if (venueId && venueId !== "new" && at) last.current = { venueId, at };
    if (!venueId || venueId === "new" || !at) {
      setCard({ window: null, error: null, loading: false });
      return;
    }
    setCard((c) => ({ ...c, loading: true }));
    // A pause first: turning the wheels of a date box changes it many times.
    timer.current = setTimeout(async () => {
      let r: Awaited<ReturnType<typeof recordForecast>>;
      try {
        r = await recordForecast(venueId, at);
      } catch {
        r = { error: "The forecast could not be loaded." };
      }
      // Only the latest question's answer is shown.
      if (n === asked.current) setCard({ window: r.window ?? null, error: r.window ? null : r.error, loading: false, deviceUrl: r.window ? undefined : r.deviceUrl });
    }, 500);
  };

  const w = card.window;
  return (
    <>
      {w ? (
        // Today's look: the air temperature large over the tin band; opens on the forecast saved with the session.
        <details className={`${fold} ${card.loading ? "opacity-60" : ""}`}>
          <summary className="flex cursor-pointer list-none flex-col gap-3 px-4 py-3 before:hidden active:bg-tile">
            <span className="flex items-end justify-between gap-3">
              <span className="font-display whitespace-nowrap text-5xl leading-none font-semibold tabular-nums">
                {`${w.air_temp_c > 0 ? "+" : ""}${w.air_temp_c}`.replace("-", "−")}
                <span className="ml-1 text-xl font-medium text-muted">°C</span>
              </span>
              <span className="min-w-0 text-right text-sm">
                <span className="block font-semibold">{weatherHeading(w.startIso, new Date())}</span>
                <span className="block truncate text-muted">
                  {card.loading ? "Updating…" : `${w.venue.name} · ${SKY_LABELS[w.sky]}`}
                </span>
              </span>
            </span>
            <TinBand c={w.air_temp_c} />
            <span className="text-xs text-muted">Saved with the session. Record what the snow was really like when you rate it.</span>
          </summary>
          <ForecastCard w={w} compact bare />
        </details>
      ) : card.loading ? (
        <p className={`${fold} flex min-h-16 items-center px-4 text-sm text-muted`}>Loading the forecast…</p>
      ) : card.error && card.deviceUrl ? (
        <DeviceForecast
          url={card.deviceUrl}
          message={`No forecast to save: ${card.error}`}
          className={`${fold} flex min-h-16 flex-col justify-center px-4 py-3`}
          // Ask the server again with what this device fetched; with no question yet, reload the page.
          onReady={() => (last.current ? follow(last.current.venueId, last.current.at) : window.location.reload())}
        />
      ) : card.error ? (
        <p className={`${fold} flex min-h-16 flex-col justify-center px-4 text-sm`}>
          {/* summarise()'s words when the moment is outside the hours fetched. */}
          {card.error.includes("outside the forecast") ? (
            <>
              <span className="font-semibold">No forecast for that date</span>
              <span className="text-muted">The weather service covers about three months back to six days ahead. No forecast is saved.</span>
            </>
          ) : (
            <span className="text-muted">No forecast to save: {card.error}</span>
          )}
        </p>
      ) : null}

      <SessionForm
        options={options}
        save={save}
        initial={initial}
        submitLabel="Save"
        cancelHref="/"
        hidden={{ record: "1", ...extraHidden }}
        onWhereWhen={follow}
        skiOwner={skiOwner}
        skiOwnerName={skiOwnerName}
        draftName={draftName}
      />
    </>
  );
}
