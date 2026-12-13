"use client";

import { useActionState, useState, useTransition } from "react";
import { RATING_WORDS } from "@/lib/history/vocab";
import { sendFeedback, stopRequests, type SendState } from "./actions";

const choice =
  "group flex min-h-16 flex-col items-center justify-center rounded-xl border border-line bg-surface px-0.5 text-center leading-tight active:bg-tile has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-on-accent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent";

/** Glide, Grip when the job had grip wax, a comment, Send. One screen, large targets. */
export function FeedbackForm({ token, hasGrip, firstName }: { token: string; hasGrip: boolean; firstName: string }) {
  const [state, action, pending] = useActionState<SendState, FormData>(sendFeedback.bind(null, token, hasGrip), {});

  if (state.sent)
    return (
      <div role="status" className="flex flex-col gap-2 rounded-xl bg-tile p-5 text-center">
        <p className="font-display text-2xl font-bold">Thank you, {firstName}!</p>
        <p className="text-muted">Your answer helps choose the wax next time.</p>
      </div>
    );
  if (state.closed) return <Closed status={state.closed} />;

  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      <Rating name="glide" legend="How was the glide?" />
      {hasGrip && <Rating name="grip" legend="How was the grip?" />}
      <label className="flex flex-col gap-2">
        <span className="font-semibold">Anything to add? (optional)</span>
        <textarea name="comment" maxLength={500} rows={3} className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-base" />
        <span className="text-sm text-muted">For example: fast on the flats, slipped on the steep hills.</span>
      </label>
      {state.error && (
        <p role="alert" className="text-danger">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="min-h-14 rounded-xl bg-accent px-4 text-lg font-semibold text-on-accent active:opacity-70 disabled:opacity-60"
      >
        {pending ? "Sending…" : "Send"}
      </button>
    </form>
  );
}

function Rating({ name, legend }: { name: string; legend: string }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-lg font-semibold">{legend}</legend>
      <div className="grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className={choice}>
            <input type="radio" name={name} value={n} className="sr-only" />
            <span className="text-xl font-bold">{n}</span>
            <span className="whitespace-nowrap text-xs tracking-tight text-muted group-has-[:checked]:text-on-accent">{RATING_WORDS[n]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Closed({ status }: { status: "used" | "expired" | "missing" }) {
  const text =
    status === "used"
      ? "This link has been used already. Thank you for answering!"
      : status === "expired"
        ? "This link has expired. Ask whoever waxed your skis for a new one."
        : "This link is not valid. Check that it was copied in full.";
  return (
    <p role="status" className="rounded-xl bg-tile p-5 text-center">
      {text}
    </p>
  );
}

/** The opt-out at the foot of the page: two taps, then no more requests. */
export function StopAsking({ token, stopped: already }: { token: string; stopped: boolean }) {
  const [asking, setAsking] = useState(false);
  const [stopped, setStopped] = useState(already);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (stopped) return <p className="text-sm text-muted">You won&apos;t be asked for feedback again.</p>;
  if (!asking)
    return (
      <button type="button" onClick={() => setAsking(true)} className="inline-flex min-h-11 items-center text-sm text-link underline">
        Don&apos;t ask me for feedback again
      </button>
    );
  return (
    <div className="flex flex-col items-center gap-2">
      <p className="text-sm">Stop all feedback requests to you?</p>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await stopRequests(token).catch(() => ({ error: "Could not do that. Check the connection and try again." }));
              if ("stopped" in r && r.stopped) setStopped(true);
              else setError(r.error ?? "Could not do that.");
            })
          }
          className="min-h-11 rounded-lg border border-line bg-surface px-4 text-sm font-semibold text-danger active:bg-tile"
        >
          {pending ? "Stopping…" : "Yes, stop"}
        </button>
        <button
          type="button"
          onClick={() => setAsking(false)}
          className="min-h-11 rounded-lg border border-line bg-surface px-4 text-sm active:bg-tile"
        >
          Keep
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
