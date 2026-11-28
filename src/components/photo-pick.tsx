"use client";

import type { RefObject } from "react";

const button =
  "flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-line px-4 text-sm active:bg-tile has-[:disabled]:opacity-50";

/**
 * Two ways to a photo, at the owner's request: Take a photo opens the camera
 * straight away (`capture`), Choose a photo opens the library. One input with
 * `capture` would force the camera and lose the library, and one without it
 * hides the camera behind a menu on some phones, so there are two. Where there
 * is no camera (a computer), both open the file picker.
 */
export function PhotoPick({
  busy,
  onPick,
  inputs,
}: {
  busy: boolean;
  onPick: (file: File | undefined) => void;
  /** Cleared by the caller after an upload, so the same photo can be picked again. */
  inputs?: RefObject<HTMLInputElement | null>[];
}) {
  return (
    <>
      <label className={button}>
        {busy ? "Uploading…" : "Take a photo"}
        <input
          ref={inputs?.[0]}
          type="file"
          accept="image/*"
          capture="environment"
          disabled={busy}
          onChange={(e) => onPick(e.target.files?.[0])}
          className="sr-only"
        />
      </label>
      <label className={button}>
        {busy ? "Uploading…" : "Choose a photo"}
        <input
          ref={inputs?.[1]}
          type="file"
          accept="image/*"
          disabled={busy}
          onChange={(e) => onPick(e.target.files?.[0])}
          className="sr-only"
        />
      </label>
    </>
  );
}
