"use client";

import Link from "next/link";
import { useActionState } from "react";
import { MIN_PASSWORD } from "@/lib/auth/new-password";
import { PasswordInput } from "@/components/password-input";
import { setPassword, type PasswordState } from "./actions";

const field = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";

export function PasswordForm() {
  const [state, action, pending] = useActionState<PasswordState, FormData>(setPassword, {});
  if (state.saved) {
    return (
      <div className="flex flex-col gap-3">
        <p role="status" className="rounded-lg border border-accent bg-tile p-3 text-sm">
          Your new password is saved. Use it the next time you sign in.
        </p>
        <Link href="/" className="flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 font-semibold text-on-accent active:opacity-70">
          Go to Today
        </Link>
      </div>
    );
  }
  return (
    // noValidate: the app's rule, the server's message names what is wrong.
    <form action={action} noValidate className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-medium">
        New password
        <PasswordInput name="password" autoComplete="new-password" className={field} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        The same password again
        <PasswordInput name="repeat" autoComplete="new-password" className={field} />
      </label>
      <p className="-mt-2 text-sm text-muted">At least {MIN_PASSWORD} characters.</p>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="min-h-11 rounded-lg bg-accent px-4 font-semibold text-on-accent active:opacity-70 disabled:opacity-50"
      >
        {pending ? "Saving…" : "Save new password"}
      </button>
    </form>
  );
}
