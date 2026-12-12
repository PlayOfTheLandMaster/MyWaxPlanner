"use client";

import { startTransition, useActionState, useState } from "react";
import type { SessionFormState } from "@/app/(app)/history/actions";
import { GLIDE_TRACK_LABELS, GRIP_TRACK_LABELS, KICK_FEELS, KICK_FEEL_LABELS, RATING_WORDS, TRACK_FEELS, type TrackFeel } from "@/lib/history/vocab";
import { SnowFields, type SnowInitial } from "@/components/snow-check-form";
import { readStravaLink } from "@/lib/history/strava";
import { PACE_UNITS, PACE_UNIT_LABELS, paceInput, readPace, type PaceUnit } from "@/lib/history/pace";

// A picked answer fills with the accent (the redesign; it was a grey tile), and
// the word under a number turns with it (group-has).
const choice =
  "group flex min-h-11 items-center justify-center rounded-lg border border-line bg-surface px-2 text-center text-sm font-semibold active:bg-tile has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-on-accent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent";
// One card for every question, a row each with lines between (the redesign).
const row = "flex flex-col gap-2 px-4 py-3";
const field = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";

/** One layer as the card names it, and the box waxes it could be swapped for. */
export type RateLayer = { id: string; zone: "glide" | "grip"; name: string };
export type RateBoxWax = { id: string; group: string; name: string };

/**
 * "How did it go?": the few taps that finish a session, all on this one card.
 * "I changed something" opens each layer's pull-down here and "Different"
 * opens the snow questions here, so one Save at the end saves everything.
 * Bigger corrections (adding a layer, km or hours lasted, race result) are Edit this
 * record, from History, once it is rated.
 */
export function RateForm({
  classic,
  hasLayers,
  askSnow,
  initialNotes,
  initialStrava = {},
  snowInitial,
  weatherInitial,
  layers = [],
  box = [],
  save,
}: {
  classic: boolean;
  hasLayers: boolean;
  /** The session's layers, for "I changed something". */
  layers?: RateLayer[];
  /** The box's waxes, offered by zone. */
  box?: RateBoxWax[];
  /** Only when there is a forecast to confirm and no actual conditions yet. */
  askSnow: boolean;
  initialNotes: string | null;
  /** What is saved already: the Strava link, km and hours lasted, pace. */
  initialStrava?: StravaInitial;
  /** Where the snow questions start when the snow was different: the forecast's guesses. */
  snowInitial: SnowInitial;
  /** The forecast's air temperature and wind, where Different's weather boxes start. */
  weatherInitial?: { air_temp_c: number | null; wind_kmh: number | null };
  save: (prev: SessionFormState, data: FormData) => Promise<SessionFormState>;
}) {
  const [state, action, pending] = useActionState<SessionFormState, FormData>(save, {});
  const [snow, setSnow] = useState("");
  const [waxed, setWaxed] = useState("planned");

  return (
    <form
      // Submitted by hand so a refused save keeps every tap (React empties a
      // form after an action={…} submission).
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="flex flex-col gap-4"
    >
      <div className="overflow-hidden rounded-2xl border border-line bg-surface divide-y divide-line">
      <div className="flex flex-col gap-1 px-4 pt-4 pb-3">
        <h2 id="rate-h" className="text-2xl font-bold">
          How did it go?
        </h2>
        <p className="text-sm text-muted">Every answer is optional. The app learns from what you give it.</p>
      </div>
        <Rating name="glide_rating" legend="Glide" />
        <TrackChoice name="glide_track" legend="Glide in or out of the track" labels={GLIDE_TRACK_LABELS} />
        {classic && <Rating name="grip_rating" legend="Grip" />}
        {classic && <TrackChoice name="grip_track" legend="Grip in or out of the track" labels={GRIP_TRACK_LABELS} />}
        {classic && (
          <fieldset className={row}>
            <legend className="float-left font-semibold">Kick</legend>
            <div className="clear-both grid grid-cols-3 gap-2">
              {KICK_FEELS.map((k) => (
                <label key={k} className={choice}>
                  <input type="radio" name="kick_feel" value={k} className="sr-only" />
                  {KICK_FEEL_LABELS[k]}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {/* One more row of 1 to 5 (the owner's call): how well the wax held up,
            which the suggestions and Insights now use. */}
        <Rating name="durability_rating" legend="Lasted" hint="How well the wax held up through the ski" />

      {(hasLayers || askSnow) && (
        <>
          {hasLayers && (
            <fieldset className={row}>
              <legend className="float-left font-semibold">The wax</legend>
              <div className="clear-both grid grid-cols-2 gap-2">
                <label className={choice}>
                  <input type="radio" name="waxed" value="planned" defaultChecked onChange={() => setWaxed("planned")} className="sr-only" />
                  Waxed as planned
                </label>
                <label className={choice}>
                  <input type="radio" name="waxed" value="changed" onChange={() => setWaxed("changed")} className="sr-only" />
                  I changed something
                </label>
              </div>
            </fieldset>
          )}
          {/* I changed something: each layer's wax, right here. Hidden, not
              removed, so switching back and forth keeps the choices; the
              server reads them only for "changed". */}
          {hasLayers && (
            <div hidden={waxed !== "changed"} className="flex flex-col gap-3 bg-tile/40 px-4 py-3">
              <p className="text-sm font-medium">What went on instead?</p>
              {layers.map((l) => (
                <label key={l.id} className="flex flex-col gap-1 text-sm">
                  <span>
                    <span className="text-muted">{l.zone === "glide" ? "Glide" : "Grip"} · </span>
                    {l.name}
                  </span>
                  <select name={`layer_${l.id}`} defaultValue="" className={field}>
                    <option value="">Kept as it was</option>
                    {box
                      .filter((b) => b.group === l.zone)
                      .map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    <option value="skip">Skipped this layer</option>
                  </select>
                </label>
              ))}
              <p className="text-xs text-muted">To add a layer, use Edit this record in History after saving.</p>
            </div>
          )}
          {askSnow && (
            <fieldset className={row}>
              <legend className="float-left font-semibold">The snow</legend>
              <div className="clear-both grid grid-cols-3 gap-2">
                <label className={choice}>
                  <input type="radio" name="snow" value="forecast" onChange={() => setSnow("forecast")} className="sr-only" />
                  As forecast
                </label>
                <label className={choice}>
                  <input type="radio" name="snow" value="different" onChange={() => setSnow("different")} className="sr-only" />
                  Different
                </label>
                <label className={choice}>
                  <input type="radio" name="snow" value="" defaultChecked onChange={() => setSnow("")} className="sr-only" />
                  Not sure
                </label>
              </div>
            </fieldset>
          )}
          {/* Different: the snow questions open here, rather than on another
              page. Hidden, not removed, so switching back and forth keeps
              what was entered; the server reads them only for Different. */}
          {askSnow && (
            <div hidden={snow !== "different"} className="flex flex-col gap-4 bg-tile/40 px-4 py-3">
              <p className="text-sm font-medium">What was the snow like?</p>
              <SnowFields initial={snowInitial} />
              {/* The weather too (the owner's request): each box starts at the forecast's figure. */}
              <p className="text-sm font-medium">And the weather?</p>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-sm font-medium">
                  Air temperature, °C
                  <input
                    name="air_temp_c"
                    type="number"
                    step="any"
                    defaultValue={weatherInitial?.air_temp_c ?? ""}
                    className={field}
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm font-medium">
                  Wind, km/h
                  <input
                    name="wind_kmh"
                    inputMode="decimal"
                    defaultValue={weatherInitial?.wind_kmh ?? ""}
                    className={field}
                  />
                </label>
              </div>
              <p className="text-xs text-muted">Filled in from the forecast. Change what was different; leave the rest.</p>
            </div>
          )}
        </>
      )}

      <div className={row}>
        <label htmlFor="rate-notes" className="font-semibold">
          Notes
        </label>
        <textarea
          id="rate-notes"
          name="notes"
          rows={3}
          defaultValue={initialNotes ?? ""}
          aria-describedby="rate-notes-hint"
          className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-base"
        />
        <p id="rate-notes-hint" className="text-sm text-muted">
          Anything worth remembering next time, such as icy in the shade after 11.
        </p>
      </div>

      {/* Optional: the activity in Strava, and what it says (the owner's request). */}
      <StravaFields initial={initialStrava} />
      </div>

      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="min-h-14 rounded-xl bg-accent px-4 text-lg font-bold text-on-accent active:opacity-70 disabled:opacity-50"
      >
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}

function Rating({ name, legend, hint }: { name: string; legend: string; hint?: string }) {
  return (
    <fieldset className={row}>
      <legend className="float-left font-semibold">{legend}</legend>
      {hint && <p className="clear-both text-sm text-muted">{hint}</p>}
      <div className="clear-both grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          // The word under each number at 12 px (the redesign; it was about 10 px, under the smallest size the app uses).
          <label key={n} className={`${choice} min-h-13 flex-col gap-0 px-0.5 leading-tight`}>
            <input type="radio" name={name} value={n} className="sr-only" />
            <span className="text-lg font-bold">{n}</span>
            <span className="text-xs font-normal text-muted group-has-[:checked]:text-on-accent">{RATING_WORDS[n]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * In the track or out of it (the owner's request): optional, so a second tap
 * on the chosen one clears it. Radios alone cannot be unpicked.
 */
function TrackChoice({ name, legend, labels }: { name: string; legend: string; labels: Record<TrackFeel, string> }) {
  const [picked, setPicked] = useState<TrackFeel | null>(null);
  return (
    <fieldset className={row}>
      {/* Its own row, named (the redesign); it was an unnamed row under the rating. */}
      <legend className="float-left font-semibold">{legend}</legend>
      <div className="clear-both grid grid-cols-2 gap-2">
        {TRACK_FEELS.map((t) => (
          <label key={t} className={choice}>
            <input
              type="radio"
              name={name}
              value={t}
              checked={picked === t}
              onChange={() => setPicked(t)}
              onClick={() => {
                if (picked === t) setPicked(null);
              }}
              className="sr-only"
            />
            {labels[t]}
          </label>
        ))}
      </div>
      <p className="text-sm text-muted">Optional. Tap again to clear.</p>
    </fieldset>
  );
}

export type StravaInitial = { url?: string | null; km?: number | null; hours?: number | null; pace?: number | null };

/** Decimal hours back as h:mm, as Strava shows a time. */
const hm = (h: number | null | undefined) => {
  if (h === null || h === undefined) return "";
  const minutes = Math.round(h * 60);
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
};

/**
 * The Strava activity and its figures. Pasting the link shows Open in Strava
 * at once (checked by readStravaLink on the device, as on the server), so
 * the skier can read the distance, moving time and pace there and type them
 * here. Distance and time are km and hours lasted; pace is Strava's own,
 * never worked out from the two (stops make that pace slower than real).
 */
function StravaFields({ initial }: { initial: StravaInitial }) {
  const [url, setUrl] = useState(initial.url ?? "");
  const [unit, setUnit] = useState<PaceUnit>("min_km");
  const [pace, setPace] = useState(paceInput(initial.pace, "min_km"));
  const link = readStravaLink(url).link ?? null;

  return (
    <div className={row}>
      <label htmlFor="rate-strava" className="font-semibold">
        Strava activity
      </label>
      <input
        id="rate-strava"
        name="strava_url"
        // Text, not type="url": the share sheet may paste a sentence around the link, which the server reads.
        type="text"
        inputMode="url"
        autoComplete="off"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        aria-describedby="rate-strava-hint"
        className={field}
      />
      {link ? (
        <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center self-start font-semibold text-link underline">
          Open in Strava ↗
        </a>
      ) : (
        <p id="rate-strava-hint" className="text-sm text-muted">
          Optional. In Strava, open the activity, tap Share, then Copy link, and paste it here. It can be added later too.
        </p>
      )}
      {link && <p className="text-sm text-muted">Read the distance, moving time and pace there and type them below.</p>}

      <div className="grid grid-cols-2 gap-3 pt-1">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Distance, km
          <input name="durability_km" type="text" inputMode="decimal" autoComplete="off" defaultValue={initial.km ?? ""} className={field} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Moving time
          <input name="durability_hours" type="text" autoComplete="off" defaultValue={hm(initial.hours)} className={field} />
        </label>
      </div>
      <p className="text-sm text-muted">Time as hours:minutes, for example 1:25. They are how far and how long the wax lasted.</p>

      <fieldset className="flex flex-col gap-2 pt-1">
        <legend className="text-sm font-medium">Pace</legend>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <input
            name="pace"
            type="text"
            // km/h needs only digits; min/km needs the colon, so the full keyboard.
            inputMode={unit === "kmh" ? "decimal" : undefined}
            autoComplete="off"
            aria-label={`Pace, ${PACE_UNIT_LABELS[unit]}`}
            value={pace}
            onChange={(e) => setPace(e.target.value)}
            className={field}
          />
          <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Pace unit">
            {PACE_UNITS.map((u) => (
              <label key={u} className={`${choice} min-w-20`}>
                <input
                  type="radio"
                  name="pace_unit"
                  value={u}
                  checked={unit === u}
                  onChange={() => {
                    // A pace already typed is turned into the other unit rather than misread.
                    const seconds = pace ? secondsFrom(pace, unit) : null;
                    setUnit(u);
                    if (seconds) setPace(paceInput(seconds, u));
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
    </div>
  );
}

/** What a typed pace is in seconds per km, or null when it cannot be read yet. */
function secondsFrom(text: string, unit: PaceUnit): number | null {
  const r = readPace(text, unit);
  return r.value ?? null;
}
