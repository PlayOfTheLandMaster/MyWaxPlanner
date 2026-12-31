"use client";

import { useState } from "react";
import { btn, btnSecondary } from "@/components/ui";

/**
 * Prints the label. On a phone or iPad the PDF goes to the share sheet, where
 * Print and a label printer's own app both are, and which the installed app can
 * be left from; a PDF opened in the installed app would have no way back. On a
 * computer it opens in a new tab, to print from there.
 */
export function LabelPrint({ url, filename, again = false }: { url: string; filename: string; /** The skis carry one already, so printing is not the next step. */ again?: boolean }) {
  const [busy, setBusy] = useState<"label" | "letter" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const print = async (paper: "label" | "letter") => {
    setError(null);
    const address = `${url}?paper=${paper}`;
    if (!window.matchMedia("(pointer: coarse)").matches || typeof navigator.canShare !== "function") {
      window.open(address, "_blank", "noopener");
      return;
    }
    setBusy(paper);
    try {
      const res = await fetch(address);
      if (!res.ok) throw new Error((await res.text()).slice(0, 200));
      const file = new File([await res.blob()], filename, { type: "application/pdf" });
      if (navigator.canShare({ files: [file] })) await navigator.share({ files: [file] });
      else window.open(address, "_blank", "noopener");
    } catch (e) {
      // Closing the share sheet without picking anything is not an error.
      if (e instanceof DOMException && e.name === "AbortError") return;
      // A slow connection can use up the tap; a second one works.
      if (e instanceof DOMException && e.name === "NotAllowedError") setError("The label took too long to load. Tap again.");
      else setError(e instanceof Error && !(e instanceof TypeError) && e.message ? e.message : "Could not make the label. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <button type="button" onClick={() => print("label")} disabled={busy !== null} className={again ? btnSecondary : btn}>
        {busy === "label" ? "Making the label…" : again ? "Print it again" : "Print label"}
      </button>
      <p className="text-sm text-muted">For a label printer: 54 × 25 mm (1 × 2⅛ in).</p>
      <button
        type="button"
        onClick={() => print("letter")}
        disabled={busy !== null}
        className="inline-flex min-h-11 items-center self-start text-link underline active:opacity-70 disabled:opacity-60"
      >
        {busy === "letter" ? "Making the page…" : "Try it on ordinary paper"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
