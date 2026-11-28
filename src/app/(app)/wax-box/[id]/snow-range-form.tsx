"use client";

import { startTransition, useActionState } from "react";
import type { WaxFormState } from "../actions";

const field = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";
const num = (n: number | null) => (n === null ? "" : String(n));

/**
 * The skier's own snow range for a shared wax, optional. Shared waxes carry
 * the range printed on them, an air temperature, which the engine matches with
 * the forecast's air temperature; this snow range is used instead only on a day
 * the skier measured the snow (temperatureBasis in lib/recommend/engine.ts).
 */
export function SnowRangeForm({
  printed,
  yours,
  save,
  clear,
}: {
  printed: string | null;
  yours: { temp_min_c: number | null; temp_max_c: number | null; old_temp_min_c?: number | null; old_temp_max_c?: number | null } | null;
  save: (prev: WaxFormState, data: FormData) => Promise<WaxFormState>;
  clear: () => Promise<void>;
}) {
  const [state, action, pending] = useActionState<WaxFormState, FormData>(save, {});

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-3">
      <div>
        <h2 className="font-semibold">Your snow range</h2>
        {/* The owner read the old example numbers (grey placeholders) as real
            values, and "Plans" as a word for something else: the boxes are
            empty now, an example is written out, and the app's suggestions are
            named as such. */}
        <p className="mt-1 text-sm text-muted">
          {printed
            ? `Optional. The label says ${printed}, an AIR TEMPERATURE, and the app matches to the forecast's air temperature. If you know the snow temperatures this wax works in (your own testing or the brand's snow chart), add them here. On days where you have measured the snow temperature, type it into Today's Skiing Conditions, the app will use measured snow temperatures instead. Your snow range is private: other skiers don't see it, and it only changes your own suggestions.`
            : "Optional. This wax prints no temperature range, so the app has nothing to match it with. If you know the snow temperatures it works in (your own testing or the brand's snow chart), add them here and the app will use them. Your snow range is private: other skiers don't see it, and it only changes your own suggestions."}
        </p>
      </div>
      <form
        // Submitted by hand so a refused save keeps what was typed (React
        // empties a form after an action={…} submission).
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          startTransition(() => action(data));
        }}
        className="flex flex-col gap-3"
      >
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium">Snow temperature range</legend>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-sm font-medium">
              <span className="font-normal text-muted">From, °C</span>
              <input name="snow_temp_min_c" type="number" step="any" defaultValue={num(yours?.temp_min_c ?? null)} className={field} />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium">
              <span className="font-normal text-muted">To, °C</span>
              <input name="snow_temp_max_c" type="number" step="any" defaultValue={num(yours?.temp_max_c ?? null)} className={field} />
            </label>
          </div>
          <p className="text-xs text-muted">For example −2 to −8. Either way round is fine.</p>
        </fieldset>
        {/* A second range for old or transformed snow, as Swix prints on its kick
            waxes; plans use it on fine-grained, transformed, icy, wet, dirty or
            man-made snow. */}
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium">A different range for old or transformed snow (optional)</legend>
          <p className="text-xs text-muted">
            Only if the wax has a separate range for old snow. If you fill this in, the range above is used for new snow (falling or
            fresh).
          </p>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-sm font-medium">
              <span className="font-normal text-muted">From, °C</span>
              <input name="old_snow_temp_min_c" type="number" step="any" defaultValue={num(yours?.old_temp_min_c ?? null)} className={field} />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium">
              <span className="font-normal text-muted">To, °C</span>
              <input name="old_snow_temp_max_c" type="number" step="any" defaultValue={num(yours?.old_temp_max_c ?? null)} className={field} />
            </label>
          </div>
        </fieldset>
        {state.error && (
          <p role="alert" className="text-sm text-danger">
            {state.error}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={pending}
            className="min-h-11 rounded-lg bg-accent px-4 font-semibold text-on-accent active:opacity-70 disabled:opacity-50"
          >
            {pending ? "Saving…" : "Save snow range"}
          </button>
          {yours && (
            <button
              type="button"
              disabled={pending}
              onClick={() => startTransition(() => clear())}
              className="min-h-11 rounded-lg border border-line px-4 active:bg-tile disabled:opacity-50"
            >
              Remove
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
