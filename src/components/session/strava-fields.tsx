"use client";

import { useRef, useState } from "react";
import { readStravaLink } from "@/lib/history/strava";
import { PACE_UNITS, PACE_UNIT_LABELS, paceInput, readPace, type PaceUnit } from "@/lib/history/pace";

// Shared by the rating card and Edit this record (12 December 2026), so the
// two ask the same way. Both fields are uncontrolled, so the record form's
// draft can put a value back; the state here only follows what is typed.

const field = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";
const choice =
  "group flex min-h-11 min-w-20 items-center justify-center rounded-lg border border-line bg-surface px-2 text-center text-sm font-semibold active:bg-tile has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-on-accent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent";

/**
 * The Strava activity box. Pasting the link shows Open in Strava at once
 * (checked by readStravaLink on the device, as on the server), so the skier
 * can read the activity's distance, moving time and pace and type them in.
 */
export function StravaLinkField({ id, initial, labelClass = "font-semibold" }: { id: string; initial?: string | null; labelClass?: string }) {
  const [url, setUrl] = useState(initial ?? "");
  const link = readStravaLink(url).link ?? null;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={labelClass}>
        Strava activity link
      </label>
      <input
        id={id}
        name="strava_url"
        // Text, not type="url": the share sheet may paste a sentence around the link, which the server reads.
        type="text"
        inputMode="url"
        autoComplete="off"
        defaultValue={initial ?? ""}
        onInput={(e) => setUrl(e.currentTarget.value)}
        onFocus={(e) => setUrl(e.currentTarget.value)}
        aria-describedby={`${id}-hint`}
        className={field}
      />
      {link ? (
        <>
          <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center self-start font-semibold text-link underline">
            Open in Strava ↗
          </a>
          <p id={`${id}-hint`} className="text-sm text-muted">
            Read the distance, moving time and pace there and type them in.
          </p>
        </>
      ) : (
        <p id={`${id}-hint`} className="text-sm text-muted">
          Optional. In Strava, open the activity, tap Share, then Copy link, and paste it here. It can be added later too.
        </p>
      )}
    </div>
  );
}

/**
 * Pace as Strava shows it, in min/km or km/h at the skier's choice; stored
 * once, as seconds per km. Never worked out from distance and time: stops
 * make that pace slower than the real one.
 */
export function PaceField({ initial }: { initial?: number | null }) {
  const [unit, setUnit] = useState<PaceUnit>("min_km");
  const box = useRef<HTMLInputElement>(null);
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium">Pace</legend>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <input
          ref={box}
          name="pace"
          type="text"
          // km/h needs only digits; min/km needs the colon, so the full keyboard.
          inputMode={unit === "kmh" ? "decimal" : undefined}
          autoComplete="off"
          aria-label={`Pace, ${PACE_UNIT_LABELS[unit]}`}
          defaultValue={paceInput(initial, "min_km")}
          className={field}
        />
        <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Pace unit">
          {PACE_UNITS.map((u) => (
            <label key={u} className={choice}>
              <input
                type="radio"
                name="pace_unit"
                value={u}
                checked={unit === u}
                onChange={() => {
                  // A pace already typed is turned into the other unit rather than misread.
                  const el = box.current;
                  const seconds = el?.value ? readPace(el.value, unit).value : null;
                  setUnit(u);
                  if (el && seconds) el.value = paceInput(seconds, u);
                }}
                className="sr-only"
              />
              {PACE_UNIT_LABELS[u]}
            </label>
          ))}
        </div>
      </div>
      <p className="text-sm text-muted">As Strava shows it: min/km such as 4:35, or km/h such as 13.2.</p>
    </fieldset>
  );
}
