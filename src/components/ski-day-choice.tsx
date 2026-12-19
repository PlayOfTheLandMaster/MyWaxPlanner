"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { SkiDay } from "@/lib/plan/ski-day";

const chip = "min-h-11 rounded-full border px-4 text-sm font-semibold active:opacity-70";
const off = "border-line bg-surface text-ink";
const on = "border-accent bg-accent text-on-accent";

/**
 * "When will you ski?" on Today (the owner's idea and choice, 19 December
 * 2026): Today, Tomorrow, or a later day the forecast reaches, folded under
 * Pick a day. Today shows Today's own button, unchanged (`today`); a later
 * day swaps in a button for that day, which waits for nothing on Today.
 * The later days open in place under the chips (no pop-ups).
 *
 * The later day's button is a plain <a>: it opens a route handler
 * (/plan/ahead) that looks up the forecast and redirects, which the client
 * router does not follow as a page.
 */
export function SkiDayChoice({
  days,
  venueId,
  today,
  label,
  className,
}: {
  days: SkiDay[];
  venueId: string;
  /** What Today shows for today: its own button, greyed or not. */
  today: ReactNode;
  /** The later day's button words, with {day} standing for the day ("tomorrow", "Sat 21 Dec"). Text, as a function cannot cross to the browser. */
  label: string;
  className: string;
}) {
  const [picked, setPicked] = useState(days[0].date);
  const [going, setGoing] = useState(false);
  const [more, setMore] = useState(false);
  // Back from the planner, the browser may show this page as it was left: undo "Getting the forecast…".
  useEffect(() => {
    const reset = () => setGoing(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  const day = days.find((d) => d.date === picked) ?? days[0];
  const later = days.slice(2);
  const pickedLater = later.find((d) => d.date === picked) ?? null;
  const pick = (date: string) => {
    setPicked(date);
    setMore(false);
  };
  const chipFor = (d: SkiDay) => (
    <button key={d.date} type="button" aria-pressed={picked === d.date} onClick={() => pick(d.date)} className={`${chip} ${picked === d.date ? on : off}`}>
      {d.label}
    </button>
  );

  return (
    <div className="flex flex-col gap-3">
      {/* On a solid card: no text sits on the background photo (the owner's rule). */}
      <div role="group" aria-labelledby="ski-day" className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-3">
        <span id="ski-day" className="text-sm font-semibold">
          When will you ski?
        </span>
        <div className="flex flex-wrap items-start gap-2">
          {chipFor(days[0])}
          {chipFor(days[1])}
          {/* The later days open in place (no pop-ups); this chip then names the day picked from them. */}
          <button type="button" aria-expanded={more} onClick={() => setMore((m) => !m)} className={`${chip} ${pickedLater ? on : off}`}>
            {pickedLater ? pickedLater.label : "Pick a day…"}
          </button>
        </div>
        {more && (
          <div className="flex flex-wrap gap-2">
            {later.map(chipFor)}
          </div>
        )}
      </div>
      {picked === days[0].date ? (
        today
      ) : (
        <div className="flex flex-col items-center gap-1">
          <a href={`/plan/ahead?venue=${venueId}&date=${day.date}`} onClick={() => setGoing(true)} className={className}>
            {going ? "Getting the forecast…" : label.replace("{day}", day.short)}
          </a>
          <span className="text-sm text-muted">Uses the forecast for {day.short} morning.</span>
        </div>
      )}
    </div>
  );
}
