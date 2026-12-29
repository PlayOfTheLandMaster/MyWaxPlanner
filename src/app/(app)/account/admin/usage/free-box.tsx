"use client";

import { useOptimistic, useTransition } from "react";
import { setAccountFree } from "../actions";

/** Ticks an account as free, saved as it is tapped. It shows the new tick at once and goes back if the save fails. */
export function FreeBox({ userId, free, who }: { userId: string; free: boolean; who: string }) {
  const [on, setOn] = useOptimistic(free);
  const [pending, start] = useTransition();
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 self-start pr-3 active:bg-tile">
      <input
        type="checkbox"
        checked={on}
        disabled={pending}
        aria-label={`Free account: ${who}`}
        className="size-5"
        onChange={(e) => {
          const next = e.target.checked;
          start(async () => {
            setOn(next);
            await setAccountFree(userId, next);
          });
        }}
      />
      <span>{pending ? "Saving…" : "Free account"}</span>
    </label>
  );
}
