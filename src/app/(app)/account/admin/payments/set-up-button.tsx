"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { btn } from "@/components/ui";
import { setUpPlans } from "./actions";

export function SetUpButton() {
  const [state, action] = useActionState(setUpPlans, {});
  return (
    <form action={action} className="flex flex-col gap-2">
      <SubmitButton className={`${btn} w-full`} pendingLabel="Setting up in Stripe…">
        Set up the plans in Stripe
      </SubmitButton>
      {state.error && (
        <p role="alert" className="rounded-lg border border-line bg-surface p-3 text-sm text-danger">
          {state.error}
        </p>
      )}
    </form>
  );
}
