"use client";

import { useRef, useState } from "react";

/**
 * A day's feedback links in one go (the UX plan's layout 3): one line per
 * skier, "Anna S.: link", to paste into the team chat. Where the browser
 * refuses the clipboard, the text is shown selected to copy by hand.
 */
export function CopyAllLinks({ links }: { links: { name: string; url: string }[] }) {
  const [state, setState] = useState<"yes" | "no" | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const text = links.map((l) => `${l.name}: ${l.url}`).join("\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("yes");
    } catch {
      setState("no");
      // Shown on the next paint; select it once it is there.
      setTimeout(() => box.current?.select(), 0);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={copy} className="min-h-11 self-start rounded-lg border border-line bg-surface px-4 font-semibold active:bg-tile">
        {state === "yes" ? `Copied ${links.length} ✓` : `Copy all links (${links.length})`}
      </button>
      <p className="text-sm text-muted">
        {state === "yes" ? "Paste them into the team chat: one line per skier, with their name." : "One line per skier, with their name, to paste into the team chat."}
      </p>
      {state === "no" && (
        <textarea
          ref={box}
          readOnly
          value={text}
          rows={Math.min(links.length, 8)}
          aria-label="All links, to copy"
          className="w-full rounded-lg border border-line bg-tile p-2 text-sm"
        />
      )}
    </div>
  );
}
