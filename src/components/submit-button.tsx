"use client";

import type React from "react";
import { useFormStatus } from "react-dom";

/**
 * A form's submit button that says so while the server works and takes no
 * more taps (the app's rule: a button that looks unchanged for two seconds is
 * tapped again, and on /carry a second tap made a second session). It must be
 * a child of the <form>, which is how useFormStatus finds it.
 *
 * `pendingLabel` replaces the button's words while it works ("Saving…");
 * `pendingNote` keeps a card-like button's contents and adds a line under them.
 * With `name` and `value`, only the button that was pressed changes its words,
 * so a row of choices (a wax's amount) shows which one is being saved.
 */
export function SubmitButton({
  children,
  className,
  pendingLabel,
  pendingNote,
  disabled = false,
  name,
  value,
  ...rest
}: {
  children: React.ReactNode;
  className?: string;
  pendingLabel?: string;
  pendingNote?: string;
  disabled?: boolean;
  name?: string;
  value?: string;
} & Pick<React.ButtonHTMLAttributes<HTMLButtonElement>, "aria-pressed" | "aria-label">) {
  const { pending, data } = useFormStatus();
  // Without a name every button in the form is "the one"; with one, only the button whose value was sent.
  const mine = pending && (name === undefined || data?.get(name) === value);
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={disabled || pending}
      aria-busy={mine || undefined}
      aria-live="polite"
      className={className}
      {...rest}
    >
      {mine && pendingLabel ? pendingLabel : children}
      {mine && pendingNote && <span className="text-sm font-semibold text-link">{pendingNote}</span>}
    </button>
  );
}
