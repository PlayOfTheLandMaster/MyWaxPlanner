"use client";

import Link from "next/link";
import type { ChartRow } from "@/lib/chart/columns";
import type { ChartPref } from "@/lib/chart/prefs";
import { HISTORY_SET, SHOP_HISTORY_SET } from "@/lib/history/chart";
import type { Sort } from "@/components/data-chart";
import { DataChart } from "../data-chart";
import { LocalTime } from "../local-time";

// History's sessions as a chart (the owner's request), drawn as Wax box →
// Skis → Chart is. A tap on a row opens the session; deleting is on its page,
// as a row in a table is too easy to hit by mistake.
export function HistoryChart({
  rows,
  initialSort,
  accountPref,
  forShop,
}: {
  rows: ChartRow[];
  initialSort: Sort;
  accountPref: ChartPref | null;
  forShop: boolean;
}) {
  return (
    <div className="flex flex-col gap-3">
      {/* Only on a phone held upright (narrow and portrait): turned, or on the iPad, it never shows. */}
      <p className="hidden rounded-lg bg-tile px-3 py-2 text-sm portrait:max-sm:block">
        <span aria-hidden>⟲ </span>Turn your phone sideways to see more columns.
      </p>
      <DataChart
        set={forShop ? SHOP_HISTORY_SET : HISTORY_SET}
        storeKey={forShop ? "wax.shopHistoryChart" : "wax.historyChart"}
        rows={rows}
        initialSort={initialSort}
        fixedNote="Date stays first."
        widths={{ date: "min-w-36 whitespace-nowrap", glide: "min-w-20", grip: "min-w-20", strava: "min-w-24", snow: "min-w-24", glideWax: "min-w-64", gripWax: "min-w-52", customerId: "min-w-28", transaction: "min-w-32" }}
        stickyClass={(key) => (key === "date" ? "sticky left-0 z-10" : "")}
        renderCell={(key, cell, r) =>
          key === "date" ? (
            <Link href={`/history/${r.id}`} className="text-link underline">
              <LocalTime iso={cell.text} format="date" />
            </Link>
          ) : key === "strava" ? (
            // Opens the day's activity in Strava, in a new tab; the row's own tap (the session) ignores a link.
            // 44 px to tap, pulled into the cell's padding (-my-2.5) so the row stays one line tall (the owner saw it grow).
            <a href={cell.text} target="_blank" rel="noopener noreferrer" className="-my-2.5 inline-flex min-h-11 items-center text-link underline">
              View ↗
            </a>
          ) : undefined
        }
        rowHref={(r) => `/history/${r.id}`}
        accountPref={accountPref}
      />
    </div>
  );
}
