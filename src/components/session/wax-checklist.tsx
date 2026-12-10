"use client";

import { useState, useTransition } from "react";
import { setWaxStep } from "@/app/(app)/session/actions";
import { StepHow } from "./step-how";
import { panel } from "@/components/fold";

/**
 * The plan's steps as a tick-off list. Ticks are saved on the session
 * (wax_steps_done), so the list and every device agree.
 * A tick shows at once and is saved behind it; if the save fails it is taken
 * back and the list says why, so it never claims a step is saved when it is not.
 */
export function WaxChecklist({
  sessionId,
  steps,
  initialDone,
}: {
  sessionId: string;
  steps: { section: string; text: string }[];
  initialDone: number[];
}) {
  const [done, setDone] = useState<number[]>(initialDone);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const toggle = (i: number) => {
    const on = !done.includes(i);
    setDone((d) => (on ? [...d, i] : d.filter((n) => n !== i)));
    setError(null);
    startTransition(async () => {
      const failed = await setWaxStep(sessionId, i, on);
      if (failed) {
        setDone((d) => (on ? d.filter((n) => n !== i) : [...d, i]));
        setError(failed);
      }
    });
  };

  const sections = [...new Set(steps.map((s) => s.section))];
  // The first step not ticked is the one in hand: tinted, its How? open (the redesign).
  const next = steps.findIndex((_, i) => !done.includes(i));
  const pct = steps.length ? Math.round((done.length / steps.length) * 100) : 0;
  return (
    <section aria-labelledby="steps-h" className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="steps-h" className="text-xl">
          Wax step by step
        </h2>
        <span className="text-sm text-muted tabular-nums" aria-live="polite">
          {done.length} of {steps.length} done
        </span>
      </div>
      <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-tile">
        <span className="block h-full rounded-full bg-active-edge transition-[width]" style={{ width: `${pct}%` }} />
      </span>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <div className={panel}>
        {sections.map((section) => (
          <div key={section || "steps"}>
            {section && <h3 className="px-4 pt-3 pb-1 text-xs font-bold text-muted">{section}</h3>}
            <ul className="divide-y divide-line">
              {steps.map((s, i) =>
                s.section !== section ? null : (
                  <li key={i} className={`px-4 py-1 ${i === next ? "bg-active" : ""}`}>
                    <label className="flex min-h-11 items-start gap-3 py-2">
                      <input type="checkbox" checked={done.includes(i)} onChange={() => toggle(i)} className="mt-0.5 size-5 shrink-0 accent-[var(--accent)]" />
                      <span className={done.includes(i) ? "text-muted line-through" : ""}>{s.text}</span>
                    </label>
                    {/* Outside the label, so opening it never ticks the step. */}
                    <div className="pl-8">
                      <StepHow key={i === next ? "next" : "other"} text={s.text} defaultOpen={i === next} />
                    </div>
                  </li>
                ),
              )}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
