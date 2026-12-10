"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";

/**
 * "Delete" beside a row in a list (a planned session, a pair of skis). One
 * tap asks, a second deletes: a row added by mistake goes without opening
 * it, and a slip of the finger beside its other buttons cannot lose one.
 */
export function ConfirmDelete({
  action,
  label,
  icon = false,
  verb = "Delete",
}: {
  action: () => Promise<void>;
  label: string;
  /**
   * An X instead of the word, for a list of cards (Sessions, History): the
   * owner asked for an easier delete and was offered a swipe or an X. An X is
   * always in sight and needs no gesture that a scrolling finger can set off.
   */
  icon?: boolean;
  /** "Remove" where nothing is deleted, only taken off a list (a skier from an organization). */
  verb?: string;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking && icon) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        aria-label={`Delete ${label}`}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted active:bg-tile"
      >
        <svg viewBox="0 0 24 24" aria-hidden className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    );
  }
  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        aria-label={`${verb} ${label}`}
        className="inline-flex min-h-11 shrink-0 items-center px-2 text-sm text-danger underline"
      >
        {verb}
      </button>
    );
  }
  return (
    <form action={action} className="flex shrink-0 items-center gap-1">
      <Buttons verb={verb} onKeep={() => setAsking(false)} />
    </form>
  );
}

/**
 * Deleting takes a second or two (a shared venue's name is first copied onto
 * every session that used it), and a Delete that looked unchanged invited
 * more taps. So while it runs it says "Deleting…" and takes no more.
 */
function Buttons({ verb, onKeep }: { verb: string; onKeep: () => void }) {
  const { pending } = useFormStatus();
  return (
    <>
      <button
        type="submit"
        disabled={pending}
        aria-live="polite"
        className="min-h-11 rounded-lg bg-danger px-3 text-sm font-semibold text-on-accent active:opacity-70 disabled:opacity-60"
      >
        {pending ? `${verb.replace(/e$/, "")}ing…` : verb}
      </button>
      {!pending && (
        <button type="button" onClick={onKeep} className="min-h-11 px-2 text-sm text-link underline">
          Keep
        </button>
      )}
    </>
  );
}
