"use client";

import { useState } from "react";
import { lastedAt, withRating, type BandBest, type Lasted, type PaceOnWax } from "@/lib/history/insights";
import { RATING_WORDS } from "@/lib/history/vocab";
import { formatPace, paceInput } from "@/lib/history/pace";

// The Insights lists that can be narrowed to one rating: a tap on 5 shows only
// the days rated 5. The choice lives on the screen only, so each list starts
// on every rating.

/**
 * A tap on a rating shows only the days with that rating; All, or a second tap,
 * shows every day again (the owner's request). Plain numbers: it had a coloured
 * dot per rating, which read as the legend of a chart that is not there.
 */
function RatingPick({ only, onPick, label = "Show days rated" }: { only: number | null; onPick: (n: number | null) => void; label?: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-1">
      <span className="text-sm text-muted">{label}</span>
      <div className="flex flex-wrap gap-1">
        {[null, 1, 2, 3, 4, 5].map((n) => (
          <button
            key={n ?? "all"}
            type="button"
            aria-pressed={only === n}
            onClick={() => onPick(only === n ? null : n)}
            className={`min-h-11 min-w-11 rounded-full border px-3 text-sm font-semibold active:opacity-70 ${
              only === n ? "border-accent bg-accent text-on-accent" : "border-line bg-surface text-ink"
            }`}
          >
            {n ?? "All"}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Your best wax for each snow temperature. With no rating picked, the best wax
 * per band, as before; with one, every wax that had a day at that rating there.
 */
export function FilteredBest({ best }: { best: BandBest[] }) {
  const [only, setOnly] = useState<number | null>(null);
  return (
    <>
      <RatingPick only={only} onPick={setOnly} />
      <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface">
        {best.map((b) => {
          const picked = only === null ? [] : withRating(b, only);
          return (
            <li key={b.band.key} className="flex items-baseline justify-between gap-3 p-3">
              <span className="shrink-0 text-sm text-muted">{b.band.label}</span>
              {only !== null ? (
                picked.length > 0 ? (
                  <span className="flex min-w-0 flex-col gap-1 text-right">
                    {picked.map((w) => (
                      <span key={w.name}>
                        <span className="font-semibold">{w.name}</span>
                        <span className="block text-sm text-muted">
                          {w.counts[only]} of {w.sessions} {w.sessions === 1 ? "day" : "days"} rated {only}
                        </span>
                      </span>
                    ))}
                  </span>
                ) : (
                  <span className="text-sm text-muted">No days rated {only}</span>
                )
              ) : b.name ? (
                <span className="min-w-0 text-right">
                  <span className="font-semibold">{b.name}</span>
                  <span className="block text-sm text-muted">
                    {RATING_WORDS[Math.round(b.average)]} ({b.average}/5) · {b.sessions} {b.sessions === 1 ? "session" : "sessions"}
                  </span>
                </span>
              ) : (
                <span className="text-sm text-muted">No rated sessions yet</span>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

/**
 * How long each wax lasted. With no score picked, the best eight by average, as
 * before; with one, every wax that had a day at that Lasted score.
 */
export function FilteredLasted({ lasting }: { lasting: Lasted[] }) {
  const [only, setOnly] = useState<number | null>(null);
  const shown = only === null ? lasting.slice(0, 8) : lastedAt(lasting, only);
  return (
    <>
      <RatingPick only={only} onPick={setOnly} label="Show days that lasted" />
      {shown.length === 0 ? (
        <p className="py-3 text-sm text-muted">No days that lasted {only}.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface">
          {shown.map((l) => (
            <li key={l.name} className="flex items-baseline justify-between gap-3 p-3">
              <span className="min-w-0 font-semibold">{l.name}</span>
              <span className="shrink-0 text-right text-sm">
                {only === null ? (
                  <>
                    <span className="font-medium">{l.average}/5</span>
                    <span className="text-muted">
                      {" "}
                      · {l.sessions} {l.sessions === 1 ? "session" : "sessions"}
                    </span>
                  </>
                ) : (
                  <span className="text-muted">
                    {l.counts[only]} of {l.sessions} {l.sessions === 1 ? "day" : "days"} lasted {only}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/**
 * Pace on each wax. It has no score of its own, so it filters on the day's rating
 * in this zone: tap 5 for the pace on the days rated 5 only. `byRating[n]` is
 * the list worked out on the server for rating n, `all` for every day.
 */
export function FilteredPace({ all, byRating }: { all: PaceOnWax[]; byRating: Record<number, PaceOnWax[]> }) {
  const [only, setOnly] = useState<number | null>(null);
  const shown = only === null ? all : (byRating[only] ?? []);
  return (
    <>
      <RatingPick only={only} onPick={setOnly} />
      {shown.length === 0 ? (
        <p className="py-3 text-sm text-muted">No pace entered on days rated {only}.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface">
          {shown.map((p) => (
            <li key={p.name} className="flex items-baseline justify-between gap-3 p-3">
              <span className="min-w-0 font-semibold">{p.name}</span>
              <span className="shrink-0 text-right text-sm">
                <span className="font-medium">{formatPace(p.average)}</span>
                <span className="block text-muted">
                  {p.sessions > 1 ? `fastest ${paceInput(p.fastest, "min_km")} /km · ` : ""}
                  {p.sessions} {p.sessions === 1 ? "session" : "sessions"}
                  {only === null ? "" : ` rated ${only}`}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
