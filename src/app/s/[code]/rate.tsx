"use client";

import { useRef, useState, useSyncExternalStore, useTransition } from "react";
import { Rating } from "@/components/feedback/rating";
import { btnSecondary, mainBtn, textBox } from "@/components/ui";
import { dayChoices, placeChoices } from "@/lib/labels/rating";
import { labelDay } from "@/lib/labels/view";
import { temp } from "@/lib/history/share";
import { lookUpDay, rateFirstDay, type RateState } from "./actions";

/** Rated, by this visitor or another: it can be done once, so nothing more is offered. */
export function Rated({ now = false }: { now?: boolean }) {
  return (
    <div role="status" className="flex flex-col gap-1 rounded-lg bg-tile p-4 text-center">
      <p className="font-display text-xl font-bold">{now ? "Thank you!" : "This wax has been rated"}</p>
      <p className="text-sm">{now ? "Your rating is with the shop. It helps them choose the wax next time." : "Each wax job can be rated once, by the person who skied on it."}</p>
    </div>
  );
}

type Found = { air: number; snow: number; at: string };

/** That day's noon temperature, asked by the app's server or, when the weather service turns it away, by this phone. */
async function look(code: string, place: string, day: string): Promise<Found | null> {
  try {
    let w = await lookUpDay(code, place, day);
    if (w && "ask" in w) {
      const reply = await fetch(w.ask, { signal: AbortSignal.timeout(8000) }).then((x) => (x.ok ? x.text() : "{}"));
      w = await lookUpDay(code, place, day, reply);
    }
    return w && "air" in w ? w : null;
  } catch {
    return null;
  }
}

const chip = "min-h-11 flex-auto whitespace-nowrap rounded-lg border px-1 font-semibold active:opacity-70";

/**
 * The first day on this wax, rated by whoever has the skis, with no account
 * (the owner's request). Folded behind one button, as most scans are to read
 * the wax. The temperature is what the shop's Insights needs and cannot know, so
 * a day and a place fill it in, and otherwise the skier may type it (the
 * owner's request, 30 December 2026). Not a form action: React empties the boxes after one, and a refused
 * answer must keep what was typed.
 * `preview`: the shop looking at its own label sees the same questions, already
 * open, and can send nothing (the owner's request, 31 December 2026).
 */
export function RateFirstDay({ code, waxedAt, asksGrip, waxedDay, preview = false }: { code: string; /** Which waxing this page showed: a pair's label moves on to the next. */ waxedAt: string | null; asksGrip: boolean; waxedDay: string | null; preview?: boolean }) {
  const [tapped, setOpen] = useState(false);
  // A preview opens by itself, but only in the browser: the server's day is not the reader's.
  const inBrowser = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const open = tapped || (preview && inBrowser);
  const [state, setState] = useState<RateState>({});
  const [pending, start] = useTransition();
  // The phone's own day; "sv-SE" writes it as 2026-12-29.
  const today = () => new Date().toLocaleDateString("sv-SE");
  const [pick, setPick] = useState<"today" | "yesterday" | "earlier">("today");
  const [picked, setDay] = useState("");
  const [place, setPlace] = useState("");
  // The day and place last looked up, and what came back. Another answer still on its way is ignored.
  const [weather, setWeather] = useState<{ key: string; found: Found | null; busy: boolean } | null>(null);
  const asked = useRef("");
  const pause = useRef<ReturnType<typeof setTimeout> | null>(null);
  const where = useRef<HTMLInputElement>(null);
  const looking = useRef<Promise<Found | null>>(Promise.resolve(null));
  // Typed over what was found: the customer was there.
  const [own, setOwn] = useState(false);
  const [typed, setTyped] = useState("");

  if (state.sent) return <Rated now />;
  if (state.closed === "done") return <Rated />;
  if (state.closed === "missing") return <p role="status">This label is no longer in use, so it cannot be rated.</p>;
  if (!open) {
    return (
      <div className="flex flex-col gap-2">
        <button type="button" onClick={() => setOpen(true)} className={mainBtn}>
          Rate your first day
        </button>
        <p className="text-center text-sm text-muted">Skied on this wax? Tell the shop how it went. No account needed. No signal on the trail? Scan again at home.</p>
      </div>
    );
  }

  const lookUp = async (onDay: string, at: string) => {
    const key = onDay && at.trim() ? `${onDay} ${at.trim()}` : "";
    if (key === asked.current) return;
    asked.current = key;
    // A figure they have already typed is kept, never replaced by a looked-up one.
    setOwn(typed.trim() !== "");
    if (!key) {
      looking.current = Promise.resolve(null);
      return setWeather(null);
    }
    setWeather({ key, found: null, busy: true });
    looking.current = look(code, at, onDay);
    const found = await looking.current;
    if (asked.current === key) setWeather({ key, found, busy: false });
  };
  const choose = (which: typeof pick, value: string) => {
    // Today is chosen from the start, so a tap on it changed nothing and looked broken: a tap goes on to the next question.
    if (which !== "earlier" && !place.trim()) where.current?.focus();
    if (which === pick) return;
    setPick(which);
    setDay(value);
    lookUp(value, place);
  };
  // Most rate it the day they ski, so a place alone is enough to look up the temperature (the owner's point).
  const day = picked || (pick === "today" ? today() : "");
  const days = dayChoices(waxedDay, today());
  const chips = [
    { key: "today" as const, label: "Today", value: today() },
    ...(days.yesterday ? [{ key: "yesterday" as const, label: "Yesterday", value: days.yesterday }] : []),
    ...(days.earlier ? [{ key: "earlier" as const, label: "Another day", value: "" }] : []),
  ];
  const choices = placeChoices(place);
  const found = own ? null : (weather?.found ?? null);

  const send = (el: HTMLFormElement) => {
    if (preview) return;
    // A number box the browser cannot read arrives empty: say so rather than drop it.
    if ((el.elements.namedItem("air") as HTMLInputElement | null)?.validity.badInput) {
      setState({ error: "That temperature could not be read. Use a number in °C, such as −7, or leave it empty." });
      return;
    }
    const form = new FormData(el);
    form.set("today", today());
    start(async () => {
      try {
        // Sent straight after the place was typed: the temperature may still be on its way.
        if (!own && !form.get("air")) {
          const late = await looking.current;
          if (late) {
            form.set("air", String(late.air));
            form.set("snow", String(late.snow));
          }
        }
        form.set("waxed_at", waxedAt ?? "");
        setState(await rateFirstDay(code, form));
      } catch {
        setState({ error: "Could not send it. Check the connection and try again." });
      }
    });
  };

  return (
    <form
      noValidate
      aria-labelledby="rate-h"
      onSubmit={(e) => {
        e.preventDefault();
        send(e.currentTarget);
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
      <p className="border-t border-line pt-4">The day&apos;s temperature helps the shop choose your wax next time.</p>
      <fieldset className="flex min-w-0 flex-col gap-2">
        <legend className="mb-2 font-semibold">When did you ski?</legend>
        {/* Waxed today, only today is possible: words, not a button with nothing to choose. */}
        {chips.length > 1 && (
          <div className="flex gap-1.5">
            {chips.map((c) => (
              <button
                key={c.key}
                type="button"
                aria-pressed={pick === c.key}
                onClick={() => choose(c.key, c.value)}
                className={`${chip} ${pick === c.key ? "border-accent bg-accent text-on-accent" : "border-line bg-surface"}`}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}
        {pick !== "earlier" && day && (
          <p role="status">
            {chips.length > 1 ? "" : "Today, "}
            {labelDay(`${day}T12:00:00Z`, "UTC")}
          </p>
        )}
        {pick === "earlier" ? (
          <input
            type="date"
            name="skied_on"
            aria-label="The day you skied"
            value={day}
            min={waxedDay ?? undefined}
            max={today()}
            onChange={(e) => {
              setDay(e.target.value);
              lookUp(e.target.value, place);
            }}
            className={`${textBox} min-w-0`}
          />
        ) : (
          <input type="hidden" name="skied_on" value={day} />
        )}
      </fieldset>
      <div className="flex flex-col gap-1">
        <label htmlFor="place" className="font-semibold">
          Where? (optional)
        </label>
        <input
          ref={where}
          id="place"
          name="place"
          maxLength={120}
          autoComplete="off"
          value={place}
          onChange={(e) => {
            setPlace(e.target.value);
            // After a pause, as the keyboard may stay open.
            const typed = e.target.value;
            if (pause.current) clearTimeout(pause.current);
            pause.current = setTimeout(() => lookUp(day, typed), 1200);
          }}
          onBlur={() => {
            if (pause.current) clearTimeout(pause.current);
            lookUp(day, place);
          }}
          className={textBox}
        />
        {choices.length > 0 && (
          // Our own list, not the browser's: that matched only the words printed, so "Yukon" missed "YT".
          <div role="group" aria-label="Places to pick" className="flex max-h-60 flex-col overflow-y-auto rounded-lg border border-line bg-surface">
            {choices.map((c) => (
              <button
                key={c}
                type="button"
                // Before the box loses focus, which would look up what was typed so far.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (pause.current) clearTimeout(pause.current);
                  setPlace(c);
                  lookUp(day, c);
                }}
                className="min-h-11 shrink-0 border-b border-line px-3 text-left last:border-b-0 active:bg-tile"
              >
                {c}
              </button>
            ))}
          </div>
        )}
        <p className="text-sm text-muted">The ski area, the nearest town or the province. The temperature is filled in for you.</p>
      </div>
      {weather?.busy && !own ? (
        <p role="status" className="rounded-lg bg-tile p-3">
          Looking up the temperature…
        </p>
      ) : found ? (
        <div className="flex items-center gap-3 rounded-lg bg-tile p-3">
          <p role="status" className="min-w-0 flex-1">
            <strong className="font-display text-xl">{temp(found.air)}</strong> at noon {pick === "today" ? "today" : pick === "yesterday" ? "yesterday" : "that day"}, {found.at}
          </p>
          <input type="hidden" name="air" value={found.air} />
          <input type="hidden" name="snow" value={found.snow} />
          <button type="button" onClick={() => setOwn(true)} className={`${btnSecondary} shrink-0`}>
            Change
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          <label htmlFor="air" className="font-semibold">
            About how cold was it? °C (optional)
          </label>
          {/* No inputMode: an iPhone's number keypads have no minus. */}
          <input id="air" type="number" step="any" name="air" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} className={textBox} />
          <p className="text-sm text-muted">
            {weather && !own ? (choices.length > 0 ? "Pick the place above to have it filled in, or type it. " : "We could not look this one up. ") : ""}For example −7, with the minus when it is below zero.
          </p>
        </div>
      )}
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
      <button type="submit" disabled={pending || preview} className={mainBtn}>
        {pending ? "Sending…" : "Send my rating"}
      </button>
      {preview && <p className="text-center text-sm">Switched off in this preview. Only your customer can send a rating.</p>}
    </form>
  );
}
