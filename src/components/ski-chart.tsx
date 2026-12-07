"use client";

import Link from "next/link";
import { SKI_COLUMNS, type ChartRow } from "@/lib/skis/chart";
import { DataChart } from "./data-chart";
import { LocalTime } from "./local-time";

// Wax box → Skis → Chart: one row per pair (the owner's request), drawn by
// DataChart. Skier and Ski stay put while the rest scrolls sideways.

// Their widths are fixed so the second can sit beside the first.
const WIDTHS: Record<string, string> = { skier: "w-28 min-w-28", ski: "w-40 min-w-40" };

export function SkiChart({ rows }: { rows: ChartRow[] }) {
  return (
    <DataChart
      set={SKI_COLUMNS}
      storeKey="wax.skiChart"
      rows={rows}
      initialSort={{ key: "skier", dir: "asc" }}
      fixedNote="Skier and Ski stay first."
      widths={WIDTHS}
      stickyClass={(key, shown) =>
        key === "skier" ? "sticky left-0 z-10" : key === "ski" ? `sticky z-10 ${shown.includes("skier") ? "left-28" : "left-0"}` : ""
      }
      renderCell={(key, cell, r) =>
        key === "ski" ? (
          <Link href={`/wax-box/skis/${r.id}`} className="text-link underline">
            {cell.text}
          </Link>
        ) : key === "waxed" ? (
          <LocalTime iso={cell.text} format="date" />
        ) : undefined
      }
    />
  );
}
