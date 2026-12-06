"use client";

import { useEffect } from "react";

/** Remembers List or Chart on this device, so Wax box → Skis opens the same way next time. */
export function RememberSkisView({ view }: { view: "list" | "chart" }) {
  useEffect(() => {
    document.cookie = `skisView=${view}; path=/; max-age=31536000; samesite=lax`;
  }, [view]);
  return null;
}
