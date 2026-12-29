"use client";

import { useOptimistic, useTransition } from "react";
import { setAccountFree } from "../actions";

/** The Free cell: ticks an account as free, saved as it is tapped. A 44 px target pulled into the cell's padding. It shows the new tick at once and goes back if the save fails. */
export function FreeBox({ userId, free, who }: { userId: string; free: boolean; who: string }) {
  const [on, setOn] = useOptimistic(free);
  const [pending, start] = useTransition();
  return (
    <label className="-my-2.5 flex w-11 min-h-11 cursor-pointer items-center active:bg-tile">
      <input
        type="checkbox"
        checked={on}
        disabled={pending}
        aria-label={`Free account: ${who}`}
        className={`size-5 ${pending ? "opacity-60" : ""}`}
        onChange={(e) => {
          const next = e.target.checked;
          start(async () => {
            setOn(next);
            await setAccountFree(userId, next);
          });
        }}
      />
    </label>
  );
}
