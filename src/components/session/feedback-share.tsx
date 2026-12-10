"use client";

import { useRef, useState, useTransition } from "react";
import { useIsClient } from "@/components/use-is-client";

/**
 * Hands a feedback link over: the phone's share sheet where there is one
 * (Messages, WhatsApp, email…), Copy link everywhere, and a QR code to show
 * a skier standing beside you. No email or text is sent by the app itself.
 */
export function FeedbackShare({ url, firstName, qr }: { url: string; firstName: string; qr: string }) {
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const [showQr, setShowQr] = useState(false);
  const text = useRef<HTMLSpanElement>(null);
  // Known only in the browser: the server draws no Share button, and the first paint matches it.
  const client = useIsClient();
  const canShare = client && typeof navigator.share === "function";

  const share = async () => {
    try {
      await navigator.share({ title: "How did your skis go?", text: `Hi ${firstName}, how did your skis go? Tap to answer:`, url });
    } catch (e) {
      // Closing the share sheet without picking anything is not an error; anything else falls back to copying.
      if (!(e instanceof DOMException && e.name === "AbortError")) await copy();
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied("yes");
    } catch {
      if (text.current) window.getSelection()?.selectAllChildren(text.current);
      setCopied("no");
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <span ref={text} className="select-all break-all rounded-lg bg-tile px-3 py-2 text-sm">
        {url}
      </span>
      <div className="flex flex-wrap gap-2">
        {canShare && (
          <button
            type="button"
            onClick={share}
            className="min-h-11 rounded-lg bg-accent px-4 font-semibold text-on-accent active:opacity-70"
          >
            Share
          </button>
        )}
        <button
          type="button"
          onClick={copy}
          className="min-h-11 rounded-lg border border-line bg-surface px-4 font-semibold active:bg-tile"
        >
          {copied === "yes" ? "Copied ✓" : "Copy link"}
        </button>
        <button
          type="button"
          onClick={() => setShowQr((v) => !v)}
          aria-expanded={showQr}
          className="min-h-11 rounded-lg border border-line bg-surface px-4 font-semibold active:bg-tile"
        >
          {showQr ? "Hide QR code" : "QR code"}
        </button>
      </div>
      {copied === "no" && <p className="text-sm text-muted">Copy it from the box instead.</p>}
      {showQr && (
        <div className="flex flex-col items-center gap-1 rounded-lg bg-white p-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- an SVG made on the server from the link */}
          <img src={qr} alt={`QR code for ${firstName}'s feedback link`} className="size-56" />
          <p className="text-center text-sm text-black">Point {firstName}&apos;s phone camera here</p>
        </div>
      )}
    </div>
  );
}

/** "Request feedback" or "Make a new link": calls the action and shows why it was refused. */
export function RequestButton({ request, label }: { request: () => Promise<string | null>; label: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const message = await request().catch(() => "Could not make a link. Reload the page and try again.");
            if (message) setError(message);
          })
        }
        className="min-h-11 self-start rounded-lg border border-accent bg-surface px-4 font-semibold active:bg-tile disabled:opacity-60"
      >
        {pending ? "Making a link…" : label}
      </button>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
