"use client";

import { useState } from "react";
import { panel } from "@/components/fold";
import type { ForecastCheck, ForecastPlaces } from "@/lib/history/insight-charts";
import { placeWords } from "@/lib/history/insight-findings";
import { ForecastChart } from "./insight-charts";

const FIRST = 5;
/** Stands for every place with too few days to say anything about; no venue has an empty name. */
const OTHER = "";
const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

/**
 * The forecast against the day, with a list of places in place of a colour
 * each (the owner's yes, 23 December 2026): a dozen places would be a dozen
 * colours. A tap on a place keeps its dots and fades the rest.
 */
export function ForecastByPlace({ check, places }: { check: ForecastCheck; places: ForecastPlaces }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const named = new Set(places.places.map((p) => p.venue));
  const faded = (venue: string | null) => {
    if (picked === null) return false;
    return picked === OTHER ? venue !== null && named.has(venue) : venue !== picked;
  };
  const row = (key: string, name: string, words: string, n: number) => (
    <li key={key}>
      <button
        type="button"
        aria-pressed={picked === key}
        onClick={() => setPicked(picked === key ? null : key)}
        className={`flex min-h-11 w-full items-baseline justify-between gap-3 px-4 py-2 text-left active:bg-tile ${picked === key ? "bg-active" : ""}`}
      >
        <span className="min-w-0 font-semibold">{name}</span>
        <span className="shrink-0 text-right text-sm">
          <span className="block font-medium">{words}</span>
          <span className="block text-muted">{days(n)}</span>
        </span>
      </button>
    </li>
  );
  return (
    <>
      <ForecastChart check={check} faded={faded} />
      {places.places.length > 0 && (
        <>
          <p className="text-sm text-muted">
            How the day usually turned out at each place, furthest from the forecast first. Tap a place to see only its days on the chart.
          </p>
          <ul className={panel}>
            {places.places.slice(0, all ? undefined : FIRST).map((p) => row(p.venue, p.venue, placeWords(p), p.days))}
            {places.other && row(OTHER, "Other places", "too few days to say", places.other.days)}
          </ul>
          {!all && places.places.length > FIRST && (
            <button
              type="button"
              onClick={() => setAll(true)}
              className="min-h-11 self-start text-sm text-link underline active:opacity-70"
            >
              Show all {places.places.length} places
            </button>
          )}
        </>
      )}
    </>
  );
}
