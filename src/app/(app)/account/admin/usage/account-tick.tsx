"use client";

import { useOptimistic, useTransition } from "react";
import type { AccountTickKey } from "@/lib/admin/accounts-chart";
import { setAccountTick } from "../actions";

const SAYS: Record<AccountTickKey, string> = { free: "Free account", shop: "Is a shop", labels: "Can make ski labels", scan: "Can scan ski labels" };

/** The Free, Shop, Ski labels or Label scanning cell, saved as it is tapped. A 44 px target pulled into the cell's padding. It shows the new tick at once and goes back if the save fails. */
export function AccountTick({ userId, tick, value, who }: { userId: string; tick: AccountTickKey; value: boolean; who: string }) {
  const [on, setOn] = useOptimistic(value);
  const [pending, start] = useTransition();
  return (
    <label className="-my-2.5 flex w-11 min-h-11 cursor-pointer items-center active:bg-tile">
      <input
        type="checkbox"
        checked={on}
        disabled={pending}
        aria-label={`${SAYS[tick]}: ${who}`}
        className={`size-5 ${pending ? "opacity-60" : ""}`}
        onChange={(e) => {
          const next = e.target.checked;
          start(async () => {
            setOn(next);
            await setAccountTick(userId, tick, next);
          });
        }}
      />
    </label>
  );
}
