"use client";

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MIN_PASSWORD } from "@/lib/auth/new-password";
import { PasswordInput } from "@/components/password-input";
import { requestReset, signIn, signUp, type AuthState } from "./actions";

export function LoginForm() {
  const linkError = useSearchParams().get("error");
  // A reset link that failed lands here with error=reset: offer a new one straight away.
  const [mode, setMode] = useState<"sign-in" | "sign-up" | "reset">(linkError === "reset" ? "reset" : "sign-in");
  const [signInState, signInAction, signingIn] = useActionState<AuthState, FormData>(signIn, {});
  const [signUpState, signUpAction, signingUp] = useActionState<AuthState, FormData>(signUp, {});
  const [resetState, resetAction, resetting] = useActionState<AuthState, FormData>(requestReset, {});

  const state = mode === "sign-in" ? signInState : mode === "sign-up" ? signUpState : resetState;
  const pending = signingIn || signingUp || resetting;

  return (
    <form action={mode === "sign-in" ? signInAction : mode === "sign-up" ? signUpAction : resetAction} className="flex flex-col gap-4">
      {mode === "reset" && (
        <div>
          <h2 className="text-lg font-semibold">Forgot your password?</h2>
          <p className="mt-1 text-sm text-muted">Enter the email you sign in with, and you&apos;ll get a link to set a new password.</p>
        </div>
      )}
      {mode === "sign-up" && (
        <p className="text-sm text-muted">By invitation: use the email address your invitation was sent to.</p>
      )}
      {mode === "sign-up" && (
        // The initial tells two people with the same first name apart; it is
        // shown as "Anna S." wherever the app names you.
        <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-3">
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">
            First name
            <input
              name="first_name"
              defaultValue={signUpState.first_name}
              autoComplete="given-name"
              maxLength={40}
              required
              className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base"
            />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">
            Last initial
            <input
              name="last_initial"
              defaultValue={signUpState.last_initial}
              autoComplete="family-name"
              maxLength={1}
              required
              className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base uppercase"
            />
          </label>
        </div>
      )}
      <label className="flex flex-col gap-1 text-sm font-medium">
        Email
        <input
          name="email"
          type="email"
          defaultValue={state.email}
          autoComplete="email"
          required
          className="min-h-11 rounded-lg border border-line bg-surface px-3 text-base"
        />
      </label>
      {mode !== "reset" && (
        <label className="flex flex-col gap-1 text-sm font-medium">
          Password
          <PasswordInput
            name="password"
            autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
            minLength={mode === "sign-up" ? MIN_PASSWORD : undefined}
            required
            className="min-h-11 rounded-lg border border-line bg-surface px-3 text-base"
          />
        </label>
      )}
      {mode === "sign-in" && (
        <button
          type="button"
          onClick={() => setMode("reset")}
          className="-mt-2 inline-flex min-h-11 items-center self-start text-sm text-link underline active:opacity-70"
        >
          Forgot password?
        </button>
      )}

      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      {!state.error && !state.message && linkError === "reset" && (
        <p role="alert" className="text-sm text-danger">
          That link to set a new password did not work: it may have expired, been used already, or been opened in a different browser.
          Send yourself a new one below, and open it on this device, in this browser.
        </p>
      )}
      {!state.error && linkError && linkError !== "reset" && (
        <p role="alert" className="text-sm text-danger">
          That link did not work: it may have expired, or been used already. Try signing in first; if that doesn&apos;t work, tap
          Create an account and use the same email address, and a new link will be sent.
        </p>
      )}
      {state.message && (
        <p role="status" className="rounded-lg border border-accent bg-tile p-3 text-sm">
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="min-h-11 rounded-lg bg-accent px-4 font-semibold text-on-accent active:opacity-70 disabled:opacity-50"
      >
        {pending ? "One moment…" : mode === "sign-in" ? "Sign in" : mode === "sign-up" ? "Create account" : resetState.sent
            ? "Resend the link"
            : "Send the link"}
      </button>

      <button
        type="button"
        onClick={() => setMode(mode === "sign-in" ? "sign-up" : "sign-in")}
        className="min-h-11 text-sm text-link underline active:opacity-70"
      >
        {mode === "sign-in" ? "New here? Create an account" : mode === "sign-up" ? "Already have an account? Sign in" : "Remembered it? Sign in"}
      </button>
    </form>
  );
}
