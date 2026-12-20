"use client";

import { useState } from "react";
import type { WaxSpread, Zone } from "@/lib/history/insights";
import type { WaxRange } from "@/lib/history/insight-charts";
import { Legend, SpreadChart } from "@/components/history/spread-chart";
import { WaxRangeChart } from "@/components/history/insight-charts";

// The two Insights charts of dots coloured by rating, each with its key as a
// filter: a tap on 5 shows only the sessions rated 5. The choice lives on the
// screen only, so each chart starts on every rating.

export function FilteredSpread({ spread, zone }: { spread: WaxSpread[]; zone: Zone }) {
  const [only, setOnly] = useState<number | null>(null);
  return (
    <>
      <Legend only={only} onPick={setOnly} />
      <SpreadChart spread={spread} zone={zone} only={only} />
    </>
  );
}

export function FilteredRanges({ waxes, zone }: { waxes: WaxRange[]; zone: Zone }) {
  const [only, setOnly] = useState<number | null>(null);
  return (
    <>
      <Legend only={only} onPick={setOnly} />
      <WaxRangeChart waxes={waxes} zone={zone} only={only} />
    </>
  );
}
