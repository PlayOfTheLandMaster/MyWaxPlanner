"use client";

import { startTransition, useActionState } from "react";
import type { SavePlanState } from "./actions";
import Link from "next/link";
import { btnSecondaryLink, mainBtn, stickyBar } from "@/components/ui";

/**
 * Start waxing saves the plan with its steps; Log what I used (the UX plan,
 * 3.2) is beside it, for waxing done without following the steps.
 */
export function SavePlanButton({ save, logHref }: { save: (prev: SavePlanState) => Promise<SavePlanState>; logHref: string }) {
  const [state, action, pending] = useActionState<SavePlanState>(save, {});
  return (
    // Sticky above the tab bar (the UX plan, 3.1): the plan can be long, and this is its one action.
    <div className={`${stickyBar} flex flex-col gap-1`}>
      <div className="grid grid-cols-[3fr_2fr] gap-2">
        <button type="button" disabled={pending} onClick={() => startTransition(() => action())} className={mainBtn}>
          {pending ? "Saving…" : "Start waxing"}
        </button>
        <Link href={logHref} className={`${btnSecondaryLink} min-h-14 text-center leading-tight`}>
          Log what I used
        </Link>
      </div>
      <p className="text-center text-xs text-muted">Saves it as today&apos;s session, with the steps. After skiing, rate it there.</p>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
    </div>
  );
}
