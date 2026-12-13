"use client";

import { startTransition, useActionState } from "react";
import type { SavePlanState } from "./actions";
import { btn } from "@/components/ui";

export function SavePlanButton({ save }: { save: (prev: SavePlanState) => Promise<SavePlanState> }) {
  const [state, action, pending] = useActionState<SavePlanState>(save, {});
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => action())}
        className={btn}
      >
        {pending ? "Saving…" : "Use this plan"}
      </button>
      <p className="text-xs text-muted">Saves it as today&apos;s session. After skiing, Today asks how it went.</p>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
    </div>
  );
}
