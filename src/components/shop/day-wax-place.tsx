"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { dayForecast, type DayForecast } from "@/app/(app)/day-wax-actions";
import { DeviceForecast } from "@/components/device-forecast";
import { foldHead, panel } from "@/components/fold";
import { SnowFields } from "@/components/snow-check-form";
import { WeatherFold } from "@/components/weather-fold";
import { HUMIDITY_LABELS, SNOW_TYPE_LABELS } from "@/lib/catalogue/labels";
import { temp } from "@/lib/history/share";
import type { DayPlace, DayWhen } from "@/lib/shop/day-wax";

export type PlaceOption = { id: string; name: string };

const WHEN: { value: DayWhen; name: string }[] = [
  { value: "today", name: "Today" },
  { value: "tomorrow", name: "Tomorrow" },
];

/**
 * Where and when most customers will ski, for choosing the day's wax (the
 * owner's request, 30 December 2026): the location, its forecast and the snow,
 * as other accounts have on Today. All optional; the fields join the form
 * around them only once a forecast has come.
 */
export function DayWaxPlace({ venues, start, saved, onReady }: { venues: PlaceOption[]; /** The venue it opens on. */ start: string; /** What the wax now set was chosen for. */ saved: DayPlace | null; /** Whether there is a forecast to suggest from. */ onReady: (ready: boolean) => void }) {
  const [venue, setVenue] = useState(start);
  const [when, setWhen] = useState<DayWhen>(saved?.when ?? "today");
  const [tries, setTries] = useState(0);
  const key = `${venue}:${when}:${tries}`;
  // Kept with what was asked, so an answer for the place before is never shown.
  const [got, setGot] = useState<{ key: string; answer: DayForecast } | null>(null);
  const answer = got?.key === key ? got.answer : null;
  useEffect(() => {
    if (!venue) return;
    let gone = false;
    dayForecast(venue, when)
      .catch((): DayForecast => ({ error: "The forecast could not be read. Check the connection." }))
      .then((a) => {
        if (gone) return;
        setGot({ key, answer: a });
        onReady(Boolean(a.window));
      });
    return () => {
      gone = true;
    };
  }, [key, venue, when, onReady]);

  const w = answer?.window;
  const forecast = w && { snow_temp_c: w.snow_temp_c, snow_humidity_band: w.snow_humidity_band, snow_type: w.snow_type, track: null };
  // Only snow put right by hand: an estimate from this morning gives way to the forecast now.
  const kept = saved?.corrected && saved.snow && saved.when === when && saved.venue_id === venue && w && saved.snow.day === w.start.slice(0, 10) ? saved.snow : null;
  const snow = kept ?? forecast;
  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-medium">
        Where most customers will ski
        <select
          name="venue_id"
          value={venue}
          onChange={(e) => {
            onReady(false);
            setVenue(e.target.value);
          }}
          className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base"
        >
          <option value="">No location, just choose the wax</option>
          {venues.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
      </label>
      <Link href="/venues/new?back=today" className="-mt-2 inline-flex min-h-11 items-center self-start text-sm text-link underline">
        + Add a location
      </Link>
      {venue && (
        <>
          <fieldset>
            <legend className="mb-1 text-sm font-medium">When</legend>
            <div className="grid grid-cols-2 gap-2">
              {WHEN.map(({ value, name }) => (
                <label key={value} className="flex min-h-11 items-center justify-center rounded-lg border border-line bg-surface px-2 text-sm font-semibold active:bg-tile has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-on-accent">
                  <input
                    type="radio"
                    name="when"
                    value={value}
                    checked={when === value}
                    onChange={() => {
                      onReady(false);
                      setWhen(value);
                    }}
                    className="sr-only"
                  />
                  {name}
                </label>
              ))}
            </div>
          </fieldset>
          <div className={panel}>
            {!answer && (
              // As tall as what replaces it, so the waxes below do not move under a finger.
              <p className="flex min-h-52 items-center px-4 text-muted">Loading the forecast…</p>
            )}
            {answer && !w && answer.deviceUrl && <DeviceForecast url={answer.deviceUrl} message={answer.error} onReady={() => setTries((n) => n + 1)} className="p-4" />}
            {answer && !w && !answer.deviceUrl && (
              <div className="flex flex-col items-start gap-2 p-4">
                <p role="alert" className="text-sm text-danger">
                  {answer.error}
                </p>
                <button type="button" onClick={() => setTries((n) => n + 1)} className="min-h-11 rounded-lg border border-line px-4 text-sm font-medium active:bg-tile">
                  Try again
                </button>
              </div>
            )}
            {w && snow && forecast && (
              <>
                <WeatherFold w={w} compact className="" venue={false} />
                <details data-snow>
                  <summary className={foldHead}>
                    <span className="min-w-0">
                      <span className="block font-semibold">Snow conditions</span>
                      <span className="block text-sm text-muted">
                        {temp(snow.snow_temp_c)} · {HUMIDITY_LABELS[snow.snow_humidity_band].toLowerCase()} · {SNOW_TYPE_LABELS[snow.snow_type].toLowerCase()}
                        {kept ? "" : " (estimate)"}
                      </span>
                    </span>
                  </summary>
                  <div key={key} className="flex flex-col gap-4 px-4 pb-4">
                    <input type="hidden" name="snow_temp_estimate" value={forecast.snow_temp_c} />
                    <SnowFields initial={snow} />
                  </div>
                </details>
              </>
            )}
          </div>
          {w && (
            <p className="text-sm text-muted">
              The forecast from {w.start.slice(11, 16)} {when}.
            </p>
          )}
        </>
      )}
    </div>
  );
}
