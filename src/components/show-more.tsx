"use client";

import { useState } from "react";
import { btnSecondary } from "@/components/ui";
import { STEP, moreButtons } from "@/lib/chart/more";

/**
 * How many rows of a long table are drawn: 50, then 50 more a tap (the owner's
 * request, 30 December 2026). Every row is on the page already, so a sort or a
 * filter still covers them all; only the drawing stops.
 */
export function useShowMore(total: number) {
  const [count, setCount] = useState(STEP);
  return { count, more: <ShowMore total={total} count={count} onShow={setCount} /> };
}

function ShowMore({ total, count, onShow }: { total: number; count: number; onShow: (n: number) => void }) {
  const { next, all } = moreButtons(total, count);
  if (!next) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-line bg-surface px-4 py-2 text-sm">
      <p role="status" className="mr-auto">
        Showing {count} of {total}
      </p>
      <button type="button" onClick={() => onShow(count + STEP)} className={btnSecondary}>
        Show {next} more
      </button>
      {all && (
        <button type="button" onClick={() => onShow(total)} className={btnSecondary}>
          Show all
        </button>
      )}
    </div>
  );
}
