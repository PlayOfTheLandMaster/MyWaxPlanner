"use client";

import { useState, useTransition } from "react";
import { Rating } from "@/components/feedback/rating";
import { mainBtn, textBox } from "@/components/ui";
import { rateFirstDay, type RateState } from "./actions";

/** Rated, by this visitor or another: it can be done once, so nothing more is offered. */
export function Rated({ now = false }: { now?: boolean }) {
  return (
    <div role="status" className="flex flex-col gap-1 rounded-lg bg-tile p-4 text-center">
      <p className="font-display text-xl font-bold">{now ? "Thank you!" : "This wax has been rated"}</p>
      <p className="text-sm">{now ? "Your rating is with the shop. It helps them choose the wax next time." : "Each wax job can be rated once, by the person who skied on it."}</p>
    </div>
  );
}

/**
 * The first day on this wax, rated by whoever has the skis, with no account
 * (the owner's request). Folded behind one button, as most scans are to read
 * the wax. Not a form action: React empties the boxes after one, and a refused
 * answer must keep what was typed.
 */
export function RateFirstDay({ code, asksGrip, waxedDay, places }: { code: string; asksGrip: boolean; waxedDay: string | null; places: string[] }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<RateState>({});
  const [pending, start] = useTransition();
  // The phone's own day; "sv-SE" writes it as 2026-12-29.
  const today = () => new Date().toLocaleDateString("sv-SE");

  if (state.sent) return <Rated now />;
  if (state.closed === "done") return <Rated />;
  if (state.closed === "missing") return <p role="status">This label is no longer in use, so it cannot be rated.</p>;
  if (!open) {
    return (
      <div className="flex flex-col gap-2">
        <button type="button" onClick={() => setOpen(true)} className={mainBtn}>
          Rate your first day
        </button>
        <p className="text-center text-sm text-muted">Skied on this wax? Tell the shop how it went. No account needed.</p>
      </div>
    );
  }

  const send = (form: FormData) =>
    start(async () => {
      try {
        form.set("today", today());
        let r = await rateFirstDay(code, form);
        if (r.weatherUrl) {
          // The weather service turned the app's server away; this phone asks it. No answer is fine: the rating goes without.
          const reply = await fetch(r.weatherUrl, { signal: AbortSignal.timeout(8000) })
            .then((x) => (x.ok ? x.text() : "{}"))
            .catch(() => "{}");
          form.set("weather", reply);
          r = await rateFirstDay(code, form);
        }
        setState(r);
      } catch {
        setState({ error: "Could not send it. Check the connection and try again." });
      }
    });

  return (
    <form
      noValidate
      aria-labelledby="rate-h"
      onSubmit={(e) => {
        e.preventDefault();
        send(new FormData(e.currentTarget));
      }}
      className="flex flex-col gap-5"
    >
      <div>
        <h2 id="rate-h" className="text-xl font-bold">
          Rate your first day
        </h2>
        <p className="text-sm">Your first day skiing on this wax. You can send it once, and it can&apos;t be changed afterwards.</p>
      </div>
      <Rating name="glide" legend="How was the glide?" />
      {asksGrip && <Rating name="grip" legend="How was the grip?" />}
      <label className="flex min-w-0 flex-col gap-1 font-semibold">
        When did you ski? (optional)
        <input type="date" name="skied_on" min={waxedDay ?? undefined} max={today()} className={`${textBox} min-w-0 font-normal`} />
      </label>
      <div className="flex flex-col gap-1">
        <label htmlFor="place" className="font-semibold">
          Where? (optional)
        </label>
        <input id="place" name="place" list="places" maxLength={120} autoComplete="off" className={textBox} />
        <datalist id="places">
          {places.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
        <p className="text-sm text-muted">Start typing and pick it if it is listed. With the day too, that day&apos;s weather is added for the shop.</p>
      </div>
      <label className="flex flex-col gap-1 font-semibold">
        Anything to add? (optional)
        <textarea name="comment" maxLength={500} rows={3} className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-base font-normal" />
      </label>
      <p className="text-sm text-muted">Only the shop that waxed your skis sees your answer.</p>
      {state.error && (
        <p role="alert" className="text-danger">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={mainBtn}>
        {pending ? "Sending…" : "Send my rating"}
      </button>
    </form>
  );
}
