"use client";

import { useState } from "react";

/**
 * Copy the list: the names on the clipboard, to paste into a message or a
 * shop's order form. Where the clipboard is refused, the text is shown to
 * select by hand instead.
 */
export function CopyList({ text }: { text: string }) {
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied("yes");
    } catch {
      setCopied("no");
    }
  };
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={copy}
        className="inline-flex min-h-11 items-center justify-center rounded-lg border border-accent px-4 font-semibold text-link active:bg-tile"
      >
        {copied === "yes" ? "Copied ✓" : "Copy the list"}
      </button>
      <p className="text-sm text-muted">Puts the names on the clipboard, to paste into a message or a shop&apos;s order form.</p>
      {copied === "no" && (
        <pre className="select-all whitespace-pre-wrap rounded-lg bg-tile p-3 text-sm">{text}</pre>
      )}
    </div>
  );
}
