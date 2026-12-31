"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { clearDayWax, refreshDayWax, repeatDayWax, setDayWax, suggestDayWax, type DayWaxState } from "@/app/(app)/day-wax-actions";
import { btn, btnSecondary } from "@/components/ui";
import { DeviceForecast } from "@/components/device-forecast";
import { LocalTime } from "@/components/local-time";
import { TIN_BG } from "@/components/weather-fold";
import type { WaxOption } from "@/lib/history/load";
import type { Zone } from "@/lib/history/vocab";
import { dayLine, type DayPlace, type DayWaxLayer } from "@/lib/shop/day-wax";
import { DayWaxPlace, type PlaceOption } from "./day-wax-place";

const ZONES: { zone: Zone; name: string }[] = [
  { zone: "glide", name: "Glide" },
  { zone: "grip", name: "Grip" },
];

/**
 * Today's wax, on a shop's Today (the owner's request, 30 December 2026): set
 * once, and every wax job started today begins with it.
 */
export function DayWaxCard({ waxes, layers, last, missing, unsuited, place, venues, near, start }: { /** A line for each wax the temperature is outside the range of. */ unsuited: string[]; /** What today's wax was chosen for; null when only the waxes were. */ place: DayPlace | null; venues: PlaceOption[]; /** The ids near the shop's home; null with no home. */ near: string[] | null; /** The location the choosing opens on. */ start: string; waxes: WaxOption[]; /** In use today; empty when none is set. */ layers: DayWaxLayer[]; /** The one before, to use again. */ last: DayWaxLayer[]; /** A wax set today has since left the box. */ missing: boolean }) {
  const [editing, setEditing] = useState(false);
  // Clear asks first: beside Change, one stray tap left the day's wax jobs empty (the owner's, 30 December 2026).
  const [clearing, setClearing] = useState(false);
  const [state, run, pending] = useActionState<DayWaxState, () => Promise<DayWaxState>>(async (_, act) => {
    const r = await act();
    if (!r.error) {
      setEditing(false);
      setClearing(false);
    }
    return r;
  }, {});
  // Choosing is far taller than the card: closing it left the screen at the foot of Today (the owner's, 31 December 2026).
  const chose = useRef(false);
  useEffect(() => {
    if (chose.current && !editing) window.scrollTo(0, 0);
    chose.current = editing;
  }, [editing]);
  const [doing, setDoing] = useState<(() => Promise<DayWaxState>) | null>(null);
  const go = (act: () => Promise<DayWaxState>) => {
    setDoing(() => act);
    startTransition(() => run(act));
  };
  const refreshing = pending && doing === refreshDayWax;
  const set = layers.length > 0;
  return (
    // While choosing, ShopToday hides what follows (peer-data-choosing): Record a wax job there read as the way to finish.
    <section aria-labelledby="day-wax-h" data-choosing={editing || undefined} className="peer flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
      <h2 id="day-wax-h" className="text-xl font-semibold">
        Today&apos;s wax
        {/* The place it was chosen for (the owner's layout). Not while choosing, when it may be changing. */}
        {set && place && !editing && (
          // The ordinary text face: only bold weights of Barlow are in the app.
          <span className="font-sans text-lg font-normal wrap-anywhere">
            {" "}
            <span className="mx-2">-</span> {place.venue}
          </span>
        )}
      </h2>
      {editing ? (
        <Editor waxes={waxes} layers={layers} place={place} venues={venues} near={near} start={start} snowWrong={Boolean(state.snow) && !pending} pending={pending} onSave={(form) => go(() => setDayWax(form))} onCancel={() => setEditing(false)} />
      ) : (
        <>
          {set ? (
            <>
              <Waxes layers={layers} waxes={waxes} />
              {place && (
                <div className="flex items-center gap-1">
                  <p className="min-w-0 text-sm" aria-live="polite">
                    For {dayLine(place)}
                    {place.read_at && (
                      <span className="whitespace-nowrap text-muted">
                        {" · "}
                        <LocalTime iso={place.read_at} format="time" />
                      </span>
                    )}
                    {place.air === null && ". No forecast could be read, so Expected temperature starts empty. Tap the arrow to try again."}
                  </p>
                  <button type="button" disabled={pending} onClick={() => go(refreshDayWax)} aria-label={refreshing ? "Refreshing the temperature" : "Refresh the temperature"} className="-my-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-link active:bg-tile">
                    <svg viewBox="0 0 24 24" aria-hidden className={`size-5 ${refreshing ? "animate-spin" : ""}`} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 12a8 8 0 1 1-2.3-5.6L20 8.5M20 4v4.5h-4.5" />
                    </svg>
                  </button>
                </div>
              )}
              {unsuited.map((line) => (
                <p key={line} className="text-sm">
                  {line} Tap Change to choose another.
                </p>
              ))}
              <p className="text-sm text-muted">Every wax job today starts with these waxes{place && place.air !== null ? ", and temperature" : ""}. You can still change it for any customer.</p>
            </>
          ) : last.length > 0 ? (
            // Its waxes are not shown: they read as already chosen (the owner's report).
            <p className="text-sm">Not set for today. Set it once, and every wax job you start today begins with it.</p>
          ) : (
            <p className="text-sm">Using the same wax all day? Set it once, and every wax job you start today begins with it.</p>
          )}
          {missing && <p className="text-sm">A wax you set is no longer in your wax box, so it is left out.</p>}
          {set && clearing ? (
            <div className="flex flex-col gap-2">
              <p className="text-sm">Clear today&apos;s wax? Wax jobs you start after this begin empty.</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={pending} onClick={() => go(clearDayWax)} className="min-h-11 rounded-lg bg-danger px-4 font-semibold text-on-accent active:opacity-70 disabled:opacity-60">
                  {pending && !refreshing ? "Clearing…" : "Clear it"}
                </button>
                {/* Where Clear was, so a double tap keeps it. */}
                <button type="button" disabled={pending} onClick={() => setClearing(false)} className={btnSecondary}>
                  Keep it
                </button>
              </div>
            </div>
          ) : (
          <div className="flex flex-wrap gap-2">
            {!set && last.length > 0 && (
              <button type="button" disabled={pending} onClick={() => go(repeatDayWax)} className={btnSecondary}>
                {pending ? "Saving…" : "Use the last one again"}
              </button>
            )}
            <button type="button" disabled={pending} onClick={() => setEditing(true)} className={btnSecondary}>
              {set ? "Change" : "Set Today's Wax"}
            </button>
            {set && (
              <button type="button" disabled={pending} onClick={() => setClearing(true)} className={btnSecondary}>
                Clear
              </button>
            )}
          </div>
          )}
        </>
      )}
      {state.error && !pending && state.deviceUrl && <DeviceForecast url={state.deviceUrl} message={state.error} onReady={() => go(refreshDayWax)} className="" />}
      {state.error && !pending && !state.deviceUrl && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
    </section>
  );
}

function Waxes({ layers, waxes }: { layers: DayWaxLayer[]; waxes: WaxOption[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {layers.map((l, i) => {
        const wax = waxes.find((w) => w.id === l.wax);
        return (
          <li key={i} className="flex items-center gap-3">
            <span aria-hidden className={`w-2.5 shrink-0 self-stretch rounded-full ${wax?.tin ? TIN_BG[wax.tin] : "bg-line"}`} />
            <span className="w-12 shrink-0 text-sm text-muted">{l.zone === "glide" ? "Glide" : "Grip"}</span>
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
              <span className="font-semibold wrap-anywhere">{wax?.label}</span>
              {wax?.range && <span className="text-sm">{wax.range}</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function Editor({ waxes, layers, place, venues, near, start: startVenue, snowWrong, pending, onSave, onCancel }: { waxes: WaxOption[]; layers: DayWaxLayer[]; place: DayPlace | null; venues: PlaceOption[]; /** The ids near the shop's home; null with no home. */ near: string[] | null; start: string; /** The last save was refused for the snow: open those questions. */ snowWrong: boolean; pending: boolean; onSave: (form: FormData) => void; onCancel: () => void }) {
  // One pull-down to begin with in each, as most jobs have one layer.
  const start = (zone: Zone) => {
    const ids = layers.filter((l) => l.zone === zone).map((l) => l.wax);
    return ids.length > 0 ? ids : [""];
  };
  const [picks, setPicks] = useState<Record<Zone, string[]>>(() => ({ glide: start("glide"), grip: start("grip") }));
  const formRef = useRef<HTMLFormElement>(null);
  const [ready, setReady] = useState(false);
  const [asking, setAsking] = useState<Zone | null>(null);
  const [said, setSaid] = useState<Partial<Record<Zone, string>>>({});
  useEffect(() => {
    if (snowWrong) formRef.current?.querySelector("details[data-snow]")?.setAttribute("open", "");
  }, [snowWrong]);
  const suggest = async (zone: Zone) => {
    if (!formRef.current) return;
    setAsking(zone);
    setSaid((x) => ({ ...x, [zone]: undefined }));
    const r = await suggestDayWax(new FormData(formRef.current), zone).catch(() => ({ waxId: null, note: "Could not get a suggestion. Check the connection and try again." }));
    // Into the empty layer, or the last one: a base wax goes on before the day's.
    const id = r.waxId;
    if (id && waxes.some((x) => x.id === id && x.group === zone))
      setPicks((p) => {
        const list = p[zone];
        if (list.includes(id)) return p;
        const at = list.includes("") ? list.indexOf("") : list.length - 1;
        return { ...p, [zone]: list.map((x, i) => (i === at ? id : x)) };
      });
    setSaid((x) => ({ ...x, [zone]: r.note }));
    setAsking(null);
  };
  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSave(new FormData(e.currentTarget));
      }}
      className="flex flex-col gap-3"
    >
      <DayWaxPlace venues={venues} near={near} start={startVenue} saved={place} onReady={setReady} />
      {ZONES.map(({ zone, name }) => {
        const own = waxes.filter((w) => w.group === zone);
        return (
          <fieldset key={zone} className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium">
              {name} {zone === "grip" && <span className="font-normal text-muted">· optional, goes on classic skis only</span>}
            </legend>
            {picks[zone].map((id, i) => (
              <select
                key={i}
                name={zone}
                aria-label={i === 0 ? `${name} wax` : `${name} wax, layer ${i + 1}`}
                value={id}
                onChange={(e) => setPicks((p) => ({ ...p, [zone]: p[zone].map((x, j) => (j === i ? e.target.value : x)) }))}
                className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base"
              >
                <option value="">{i === 0 ? `No ${name.toLowerCase()} wax` : "No wax"}</option>
                {own.map((w) => (
                  <option key={w.id} value={w.id}>
                    {[w.label, w.range].filter(Boolean).join(" · ")}
                  </option>
                ))}
              </select>
            ))}
            {ready && own.length > 0 && (
              <button type="button" disabled={asking !== null} onClick={() => void suggest(zone)} className="min-h-11 self-start rounded-lg border border-accent bg-surface px-4 text-sm font-semibold text-link active:bg-tile disabled:opacity-60">
                {asking === zone ? "Looking…" : `Suggest a ${name.toLowerCase()} wax`}
              </button>
            )}
            {said[zone] && (
              <p role="status" className="text-sm">
                {said[zone]}
              </p>
            )}
            {picks[zone].every(Boolean) && picks[zone].length < 4 && (
              <button type="button" onClick={() => setPicks((p) => ({ ...p, [zone]: [...p[zone], ""] }))} className="inline-flex min-h-11 items-center self-start text-sm text-link underline">
                + Another {name.toLowerCase()} layer
              </button>
            )}
          </fieldset>
        );
      })}
      <p className="text-sm text-muted">Choose them in the order they go on. Wax jobs already started keep their own waxes.</p>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className={btn}>
          {pending ? "Saving…" : "Save today's wax"}
        </button>
        <button type="button" disabled={pending} onClick={onCancel} className={btnSecondary}>
          Cancel
        </button>
      </div>
    </form>
  );
}
