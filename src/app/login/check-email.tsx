"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { btnSecondary } from "@/components/ui";
import { resendSignUp, type AuthState } from "./actions";

/** Supabase refuses a second email to one address within a minute. */
const WAIT_MS = 60_000;

/**
 * What takes the sign-up form's place once the email has gone. The form used to
 * stay, its password emptied and Create account still live, which read as not
 * done yet.
 */
export function CheckEmail({ email, onStartAgain, onSignIn }: { email: string; onStartAgain: () => void; onSignIn: () => void }) {
  // A time, not a count: a browser stops the clock of a tab left for the mail app.
  const [until, setUntil] = useState(() => Date.now() + WAIT_MS);
  const [now, setNow] = useState(() => Date.now());
  const [state, action, pending] = useActionState<AuthState, FormData>(async (prev, formData) => {
    const next = await resendSignUp(prev, formData);
    if (next.sent) {
      setUntil(Date.now() + WAIT_MS);
      setNow(Date.now());
    }
    return next;
  }, {});

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // The button that was pressed has gone, so the heading takes the focus.
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  const left = Math.max(0, Math.ceil((until - now) / 1000));
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4" aria-labelledby="check-email">
      <h2 id="check-email" ref={heading} tabIndex={-1} className="text-xl font-semibold outline-none">
        Check your email
      </h2>
      <p>
        We sent a link to <strong className="wrap-anywhere">{email}</strong>. Open it on this device, in this browser, to finish creating your
        account.
      </p>
      <p className="text-sm text-muted">
        It comes from noreply@mywaxplanner.com. If it isn&apos;t there in a few minutes, look in spam or junk.
      </p>
      {state.message && (
        <p role="status" className="rounded-lg bg-tile p-3 text-sm">
          {state.message}
        </p>
      )}
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <form action={action}>
        <input type="hidden" name="email" value={email} />
        <button type="submit" disabled={pending || left > 0} className={`${btnSecondary} w-full`}>
          {pending ? "Sending…" : left > 0 ? `Send the link again (in ${left} s)` : "Send the link again"}
        </button>
      </form>
      <div className="flex flex-wrap justify-between gap-x-4">
        <button type="button" onClick={onStartAgain} className="min-h-11 text-sm text-link underline active:opacity-70">
          Wrong address? Start again
        </button>
        <button type="button" onClick={onSignIn} className="min-h-11 text-sm text-link underline active:opacity-70">
          Already have an account? Sign in
        </button>
      </div>
    </section>
  );
}
