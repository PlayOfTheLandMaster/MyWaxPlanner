"use client";

import { useState } from "react";
import { WaxLines } from "@/components/labels/wax-lines";
import { btnSecondary } from "@/components/ui";
import { labelWaxes, type LabelLayer } from "@/lib/labels/view";

const LAYERS: LabelLayer[] = [
  { zone: "glide", position: 1, layer_role: "base", wax: "Vauhti Service Wax Cold" },
  { zone: "glide", position: 2, layer_role: "temperature", wax: "Swix HS6 Blue" },
  { zone: "glide", position: 3, layer_role: "top_coat", wax: "Vauhti TOP RACE Blue Block" },
];

/** The waxes, or how they read when the shop keeps them private. Only a sample may hold both: a real page is never sent a private wax. */
export function SampleWax() {
  const [hidden, setHidden] = useState(false);
  return (
    <>
      <div aria-live="polite" className="flex flex-col gap-3">
        <WaxLines waxes={labelWaxes(hidden ? null : LAYERS, "A.S.")} waxedOn="29 December 2026" waxedBy="Sam T." />
      </div>
      <button type="button" onClick={() => setHidden(!hidden)} className={btnSecondary}>
        {hidden ? "Show the waxes again" : "See it with the wax kept private"}
      </button>
    </>
  );
}
