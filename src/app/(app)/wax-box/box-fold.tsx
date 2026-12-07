"use client";

import { useEffect, useRef } from "react";

// A wax box group (Glide, Grip, …) that folds from its heading. Open unless
// the skier folded it before on this device; a group holding a wax just added
// always opens, so the "added" mark is never hidden. Per device and best
// effort: a private window simply starts open each time.
// Glide, Grip and Cleaners and solvents start folded on every visit instead
// (the owner's call), unless they hold a wax just added; opening one is not kept.
const STARTS_FOLDED = new Set(["glide", "grip", "solvent"]);
const KEY = "wax-box:folded";

function readFolded(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function BoxFold({
  group,
  forceOpen,
  heading,
  children,
}: {
  group: string;
  forceOpen: boolean;
  heading: React.ReactNode;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const startsFolded = STARTS_FOLDED.has(group) && !forceOpen;

  // Rendered open on the server; folded ones close once the page is live.
  useEffect(() => {
    if (!forceOpen && !STARTS_FOLDED.has(group) && ref.current && readFolded().includes(group)) ref.current.open = false;
  }, [group, forceOpen]);

  return (
    <details
      ref={ref}
      open={!startsFolded}
      onToggle={(e) => {
        if (STARTS_FOLDED.has(group)) return;
        const open = (e.currentTarget as HTMLDetailsElement).open;
        try {
          const rest = readFolded().filter((g) => g !== group);
          localStorage.setItem(KEY, JSON.stringify(open ? rest : [...rest, group]));
        } catch {
          // Storage unavailable: the fold still works, it just isn't remembered.
        }
      }}
    >
      <summary className="mb-2 flex min-h-11 cursor-pointer items-center gap-2 font-semibold">{heading}</summary>
      {children}
    </details>
  );
}
