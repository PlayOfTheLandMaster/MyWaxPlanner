"use client";

import { useState } from "react";
import { btnSecondary } from "@/components/ui";

const UNDER: [string, string][] = [
  ["Glide wax", "Swix HS6 Blue"],
  ["Base wax", "Vauhti Service Wax Cold"],
];

/** The waxes, or how they read when the shop keeps them private. Only a sample may hold both: a real page is never sent a private wax. */
export function WaxOrPrivate() {
  const [hidden, setHidden] = useState(false);
  return (
    <section aria-label="Wax" className="flex flex-col gap-3 border-t border-line pt-4">
      <div aria-live="polite">
        <p className="text-muted">{hidden ? "Wax" : "Finishing glide for A.S."}</p>
        <h1 className="text-3xl font-bold">{hidden ? "Private" : "Vauhti TOP RACE Blue Block"}</h1>
        <p>Waxed 29 December 2026</p>
      </div>
      {!hidden && (
        <dl>
          {UNDER.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-1">
              <dt className="text-muted">{k}</dt>
              <dd className="text-right font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      <button type="button" onClick={() => setHidden(!hidden)} className={btnSecondary}>
        {hidden ? "Show the waxes again" : "See it with the wax kept private"}
      </button>
    </section>
  );
}
