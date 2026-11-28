"use client";

import { useState } from "react";
import { howTo } from "@/lib/recommend/how";

/**
 * "How?" under a waxing step: what corking in, horsehair brushing, scraping
 * and the rest mean and how to do them (lib/recommend/how.ts). Nothing when
 * the step needs no explaining. Open from the start for a guided waxer, folded
 * for an expert; either can tap to open or close it.
 */
export function StepHow({ text, defaultOpen, large = false }: { text: string; defaultOpen: boolean; large?: boolean }) {
  const hows = howTo(text);
  const [open, setOpen] = useState(defaultOpen);
  if (hows.length === 0) return null;
  return (
    <div className={large ? "text-base" : "text-sm"}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="inline-flex min-h-11 items-center text-link underline"
      >
        {open ? "Hide how" : "How?"}
      </button>
      {open && (
        <dl className="flex flex-col gap-2 rounded-lg bg-tile p-3">
          {hows.map((h) => (
            <div key={h.term}>
              <dt className="font-semibold">{h.term}</dt>
              <dd className="text-muted">{h.text}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
