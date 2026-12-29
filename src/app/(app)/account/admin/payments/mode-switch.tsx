"use client";

import { useActionState } from "react";
import { panel } from "@/components/fold";
import type { PaymentMode } from "@/lib/payments/mode";
import { setPaymentMode } from "./actions";

const CHOICES: { mode: PaymentMode; title: string; detail: string }[] = [
  { mode: "off", title: "Off", detail: "Nobody is offered a paid plan. Anyone who has paid keeps theirs." },
  { mode: "admin", title: "Only me", detail: "You alone see the paid plans, to try them out." },
  { mode: "on", title: "On", detail: "Everyone can buy a plan." },
];

/** One tap moves the switch; the one in use is filled. */
export function ModeSwitch({ mode }: { mode: PaymentMode }) {
  const [state, action, pending] = useActionState(setPaymentMode, {});
  return (
    <form action={action} className="flex flex-col gap-2">
      <div className={panel}>
        {CHOICES.map((c) => {
          const on = c.mode === mode;
          return (
            <button
              key={c.mode}
              type="submit"
              name="mode"
              value={c.mode}
              aria-pressed={on}
              disabled={pending || on}
              className={`flex min-h-14 w-full flex-col justify-center px-4 py-2 text-left ${on ? "bg-accent text-on-accent" : "active:bg-tile disabled:opacity-60"}`}
            >
              <span className="font-semibold">
                {c.title}
                {on && " ✓"}
              </span>
              <span className={`text-sm ${on ? "" : "text-muted"}`}>{c.detail}</span>
            </button>
          );
        })}
      </div>
      {pending && (
        <p role="status" className="rounded-lg border border-line bg-surface p-3 text-sm">
          Saving…
        </p>
      )}
      {!pending && state.error && (
        <p role="alert" className="rounded-lg border border-line bg-surface p-3 text-sm text-danger">
          Not changed. {state.error}
        </p>
      )}
    </form>
  );
}
