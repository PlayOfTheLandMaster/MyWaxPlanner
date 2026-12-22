"use client";

import { useState } from "react";

// A long tick group folded into one pull-down row (the owner's request, 22
// December 2026): History's Filter grew too tall once a skier had many
// venues, pairs and brands. It is a <details>, not a <select multiple>, so picking
// several still means "any of them", the ticks stay real checkboxes in the
// GET form while folded, and the iPad shows no picker of its own. The row
// says what is ticked, so the fold need not be opened to check.
export function TickPulldown({
  name,
  legend,
  values,
  options,
}: {
  name: string;
  legend: string;
  values: string[];
  options: [string, string][];
}) {
  const [picked, setPicked] = useState<string[]>(values.filter((v) => options.some(([o]) => o === v)));
  if (options.length === 0) return null;
  const labelOf = new Map(options);
  const summary = picked.length === 0 ? "Any" : picked.length === 1 ? (labelOf.get(picked[0]) ?? "1 picked") : `${picked.length} picked`;
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <details className="group rounded-lg border border-line bg-surface">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-base before:hidden active:bg-tile">
          <span className={`min-w-0 flex-1 truncate ${picked.length === 0 ? "text-muted" : ""}`}>{summary}</span>
          <span aria-hidden className="text-muted transition-transform group-open:rotate-180">
            ▾
          </span>
        </summary>
        <div className="max-h-72 overflow-y-auto border-t border-line">
          {options.map(([v, l]) => (
            <label key={v} className="flex min-h-11 items-center gap-3 border-b border-line px-3 text-sm last:border-b-0 active:bg-tile has-[:checked]:bg-tile">
              <input
                type="checkbox"
                name={name}
                value={v}
                defaultChecked={values.includes(v)}
                onChange={(e) => setPicked((p) => (e.target.checked ? [...p, v] : p.filter((x) => x !== v)))}
                className="size-5 shrink-0"
              />
              <span className="min-w-0">{l}</span>
            </label>
          ))}
        </div>
      </details>
    </fieldset>
  );
}
