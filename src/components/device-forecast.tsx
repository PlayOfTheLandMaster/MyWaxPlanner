"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { saveDeviceForecast } from "@/app/(app)/weather-actions";

/**
 * Open-Meteo refused the server (Vercel's servers share their internet
 * addresses with many sites, and it limits each address). This device asks
 * instead, from its own address, and hands the reply to the server, which
 * keeps it for this account for an hour; then the page is drawn again with it
 * (the owner's choice of fix). Tried by itself once; after that, a button.
 */
export function DeviceForecast({ url, message, onReady, className }: { url: string; message: string; onReady?: () => void; className: string }) {
  const router = useRouter();
  const [state, setState] = useState<"asking" | "failed">("asking");
  const started = useRef(false);

  async function ask() {
    setState("asking");
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
      if (res.ok && (await saveDeviceForecast(url, await res.json()))) {
        if (onReady) onReady();
        else router.refresh();
        return;
      }
    } catch {
      // Offline, or refused here too: say so below.
    }
    setState("failed");
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    // Once per address every two minutes by itself, so a reply the server
    // could not use never starts a loop of asking.
    const key = `device-forecast:${url}`;
    let recent = false;
    try {
      recent = Date.now() - Number(sessionStorage.getItem(key) ?? 0) < 120_000;
      sessionStorage.setItem(key, String(Date.now()));
    } catch {
      // Storage blocked: ask anyway.
    }
    if (recent) {
      setState("failed");
      return;
    }
    void ask();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when shown
  }, [url]);

  return (
    <div role="status" className={className}>
      {state === "asking" ? (
        <p className="text-sm text-muted">The weather service is busy for the app&apos;s server. Asking for the forecast from this device…</p>
      ) : (
        <div className="flex flex-col items-start gap-2">
          <p className="text-sm text-danger">{message}</p>
          <button type="button" onClick={() => void ask()} className="min-h-11 rounded-lg border border-line px-4 text-sm font-medium active:bg-tile">
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
