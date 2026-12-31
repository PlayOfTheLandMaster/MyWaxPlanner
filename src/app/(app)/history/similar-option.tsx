"use client";

import { useRef, useState } from "react";

/** What each field holds with no filter: what a second tap goes back to when the page opened with this already applied. */
const CLEAR: Record<string, string> = { period: "season", sort: "date" };

/** How one form control stood before the first tap, to put it back. */
type Was = { el: HTMLInputElement; value: string; checked: boolean };

/**
 * "Days similar to today", inside the Filter fold. A tap fills Period, Snow
 * from and to, Snow humidity and the best-glide sort from today's forecast,
 * without applying; a second tap puts back what was there before. Either way
 * Apply Filter is what changes the list. The fold is tick boxes: a ticked
 * group (Snow humidity) gets only today's value ticked, a box its value.
 * The temperature is also sent on its own (`near`), so the range holds even
 * when the two boxes come empty (parseFilters).
 */
export function SimilarOption({ fields, near, detail, initiallyOn }: { fields: Record<string, string>; /** The snow temperature the days must be near. */ near: number; detail: string; initiallyOn: boolean }) {
  const [on, setOn] = useState(initiallyOn);
  const [touched, setTouched] = useState(false);
  const before = useRef<Was[] | null>(null);
  // Any hidden box the first tap had to add (Sort has no box in the fold).
  const added = useRef<HTMLInputElement[]>([]);

  const toggle = (form: HTMLFormElement) => {
    const controls = (name: string) =>
      [...form.querySelectorAll<HTMLInputElement>("input")].filter((el) => el.name === name);
    if (!on) {
      const was: Was[] = [];
      for (const [name, value] of Object.entries(fields)) {
        let els = controls(name);
        if (els.length === 0) {
          const hidden = document.createElement("input");
          hidden.type = "hidden";
          hidden.name = name;
          form.appendChild(hidden);
          added.current.push(hidden);
          els = [hidden];
        }
        for (const el of els) {
          was.push({ el, value: el.value, checked: el.checked });
          if (el.type === "checkbox" || el.type === "radio") el.checked = el.value === value;
          else el.value = value;
        }
      }
      before.current = was;
    } else {
      if (before.current) {
        for (const w of before.current) {
          w.el.checked = w.checked;
          w.el.value = w.value;
        }
      } else {
        // Opened already applied: back to no filter.
        for (const name of Object.keys(fields)) {
          for (const el of controls(name)) {
            if (el.type === "checkbox") el.checked = false;
            else if (el.type === "radio") el.checked = el.value === (CLEAR[name] ?? "");
            else el.value = CLEAR[name] ?? "";
          }
        }
      }
      for (const el of added.current) el.remove();
      added.current = [];
      before.current = null;
    }
    setOn(!on);
    setTouched(true);
  };

  return (
    <div className="flex flex-col gap-1">
      {on && <input type="hidden" name="near" value={near} />}
      <button
        type="button"
        aria-pressed={on}
        onClick={(e) => e.currentTarget.form && toggle(e.currentTarget.form)}
        className={`flex min-h-11 items-start gap-3 rounded-lg border px-3 py-2 text-left active:bg-tile ${on ? "border-accent bg-tile" : "border-line bg-surface"}`}
      >
        {/* A tick box drawn, so on and off read at a glance. */}
        <span
          aria-hidden
          className={`mt-0.5 flex size-5 flex-none items-center justify-center rounded border-2 text-xs font-bold ${on ? "border-accent bg-accent text-on-accent" : "border-muted"}`}
        >
          {on ? "✓" : ""}
        </span>
        <span className="flex flex-col">
          <span className="font-semibold">Days similar to today</span>
          <span className="text-sm text-muted">{detail}</span>
        </span>
      </button>
      {touched && (
        <p role="status" className="text-sm">
          {on ? "Filled in below." : "Put back as it was."} Tap Apply Filter to update the list.
        </p>
      )}
    </div>
  );
}
