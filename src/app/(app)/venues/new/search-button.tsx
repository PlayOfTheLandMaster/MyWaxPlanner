"use client";

import { useEffect, useState } from "react";

/**
 * Search, which says it is searching: looking around a town as well as by
 * name takes several seconds, because OpenStreetMap is asked once a second.
 */
export function SearchButton() {
  const [busy, setBusy] = useBusy();
  return (
    <button
      type="submit"
      onClick={() => setTimeout(() => setBusy(true))}
      aria-live="polite"
      className="min-h-11 shrink-0 rounded-lg border border-line px-4 text-sm font-semibold"
    >
      {busy ? "Searching…" : "Search"}
    </button>
  );
}

/** The whole map, when the place is not on our list of ski areas; it says it is searching too. */
export function WideSearch({ href }: { href: string }) {
  const [busy, setBusy] = useBusy();
  return (
    <a
      href={href}
      onClick={() => setTimeout(() => setBusy(true))}
      aria-live="polite"
      className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line bg-surface px-4 text-sm font-semibold active:bg-tile"
    >
      {busy ? "Searching…" : "Not here? Search the whole map"}
    </a>
  );
}

function useBusy() {
  const [busy, setBusy] = useState(false);
  // Back to this page from the browser's history: the old page, still "Searching…".
  useEffect(() => {
    const reset = () => setBusy(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  return [busy, setBusy] as const;
}
