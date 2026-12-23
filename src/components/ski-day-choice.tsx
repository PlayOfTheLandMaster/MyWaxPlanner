"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import type { SkiDay } from "@/lib/plan/ski-day";

const chip = "min-h-11 rounded-full border px-4 text-sm font-semibold active:opacity-70";
const off = "border-line bg-surface text-ink";
const on = "border-accent bg-accent text-on-accent";
const textLink = "inline-flex min-h-11 items-center justify-center text-center text-sm text-link underline";
/** Not a date, so it can share `picked` with the days. */
const UNSURE = "unsure";

/**
 * "When will you ski?" on Today (the owner's idea and choice, 19 December
 * 2026): Today, Tomorrow, or a later day the forecast reaches, folded under
 * Pick a day. Today shows Today's own button, unchanged (`today`); a later
 * day swaps in a button for that day, which waits for nothing on Today.
 * The later days open in place under the chips (no pop-ups).
 *
 * Not sure yet (the owner's call, 19 December 2026, merging Today's own
 * Wax for a future ski button into this one question) opens the form for
 * waxes already put on for a day not known (`?later=1`): no location,
 * forecast or Skiing Conditions are needed, so it never waits. Without a
 * venue there is no forecast to plan a later day on, so only Today and
 * Not sure yet are offered.
 *
 * An expert has the question in the same place (the owner's yes, 23 December
 * 2026; it sat under Record a wax job, which looked as if it obeyed it and
 * did not): a later day leads with Record waxes for a later ski, and the
 * app's suggestion for that day is a link under it (`recordsOwn`).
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
  unsureLabel,
  className,
  recordsOwn = false,
}: {
  days: SkiDay[];
  venueId: string | null;
  /** What Today shows for today: its own button, greyed or not. */
  today: ReactNode;
  /** The later day's button words, with {day} standing for the day ("tomorrow", "Sat 21 Dec"). Text, as a function cannot cross to the browser. */
  label: string;
  /** The Not sure yet button's words. */
  unsureLabel: string;
  className: string;
  /** An expert, who picks their own waxes. */
  recordsOwn?: boolean;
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
  const unsure = picked === UNSURE;
  const day = days.find((d) => d.date === picked) ?? days[0];
  const later = days.slice(2);
  const pickedLater = later.find((d) => d.date === picked) ?? null;
  const pick = (date: string) => {
    setPicked(date);
    setMore(false);
  };
  const chipFor = (d: SkiDay) => (
    <button
      key={d.date}
      type="button"
      aria-pressed={picked === d.date}
      onClick={() => pick(d.date)}
      className={`${chip} ${picked === d.date ? on : off}`}
    >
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
          {venueId && chipFor(days[1])}
          {/* The later days open in place (no pop-ups); this chip then names the day picked from them. */}
          {venueId && (
            <button type="button" aria-expanded={more} onClick={() => setMore((m) => !m)} className={`${chip} ${pickedLater ? on : off}`}>
              {pickedLater ? pickedLater.label : "Pick a day…"}
            </button>
          )}
          <button type="button" aria-pressed={unsure} onClick={() => pick(UNSURE)} className={`${chip} ${unsure ? on : off}`}>
            Not sure yet
          </button>
        </div>
        {more && venueId && <div className="flex flex-wrap gap-2">{later.map(chipFor)}</div>}
      </div>
      {picked === days[0].date ? (
        today
      ) : (
        <>
          {(unsure || recordsOwn) && (
            <div className="flex flex-col items-center gap-1">
              <Link href="/history/new?record=1&later=1" className={className}>
                {unsureLabel}
              </Link>
              <span className="text-center text-sm text-muted">Enter the waxes you put on. The weather is added on the day you ski.</span>
            </div>
          )}
          {!unsure && (
            <div className="flex flex-col items-center gap-1">
              <a
                href={`/plan/ahead?venue=${venueId}&date=${day.date}`}
                onClick={() => setGoing(true)}
                className={recordsOwn ? textLink : className}
              >
                {going ? "Getting the forecast…" : label.replace("{day}", day.short)}
              </a>
              <span className="text-sm text-muted">Uses the forecast for {day.short} morning.</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
