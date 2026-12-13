"use client";

import { startTransition, useActionState } from "react";
import type { SavePlanState } from "./actions";
import { mainBtn, stickyBar } from "@/components/ui";

export function SavePlanButton({ save }: { save: (prev: SavePlanState) => Promise<SavePlanState> }) {
  const [state, action, pending] = useActionState<SavePlanState>(save, {});
  return (
    // Sticky above the tab bar (the UX plan, 3.1): the plan can be long, and this is its one action.
    <div className={`${stickyBar} flex flex-col gap-1`}>
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => action())}
        className={mainBtn}
      >
        {pending ? "Saving…" : "Start waxing"}
      </button>
      <p className="text-center text-xs text-muted">Saves it as today&apos;s session, with the steps. After skiing, rate it there.</p>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
    </div>
  );
}
