"use client";

import { useRef, useState, useTransition } from "react";
import { discardSkierPhoto, uploadSkierPhoto } from "@/lib/wax-box/photo-upload";
import { setSkierPhoto } from "@/app/(app)/account/skier-actions";
import { SkierAvatar } from "./skier-avatar";

/**
 * A skier's photo, or the account holder's: shown round, as it appears in the
 * skier picker and at the top of screens. Saves as soon as it is picked, like
 * a wax's photo; only this account can see it.
 */
export function SkierPhoto({ who, userId, name, url }: { who: string; userId: string; name: string; url: string | null }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  async function upload(file: File | undefined) {
    if (!file) return;
    setError(null);
    setDone(null);
    setBusy(true);
    const up = await uploadSkierPhoto(file, userId, who);
    if ("error" in up) {
      setError(up.error);
    } else {
      const message = await setSkierPhoto(who, up.path).catch(() => "Could not save it. Reload the page and try again.");
      if (message) {
        await discardSkierPhoto(up.path);
        setError(message);
      } else setDone("Photo saved.");
    }
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  return (
    <div className="flex items-center gap-4">
      <SkierAvatar name={name} photo={url} />
      <div className="flex flex-1 flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <label className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-line px-4 text-sm active:bg-tile">
            {busy ? "Uploading…" : url ? "Change photo" : "Add a photo"}
            <input ref={input} type="file" accept="image/*" disabled={busy} onChange={(e) => upload(e.target.files?.[0])} className="sr-only" />
          </label>
          {url && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                startTransition(async () => {
                  setDone(null);
                  setError(null);
                  const message = await setSkierPhoto(who, null).catch(() => "Could not remove it. Reload the page and try again.");
                  if (message) setError(message);
                  else setDone("Photo removed.");
                })
              }
              className="min-h-11 rounded-lg border border-line px-4 text-sm text-danger active:bg-tile"
            >
              Remove photo
            </button>
          )}
        </div>
        {!url && !done && <p className="text-xs text-muted">Shown with the name wherever you pick whose skis. Private to your account.</p>}
        {done && (
          <p role="status" className="text-sm">
            {done}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
