"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { panel } from "@/components/fold";
import { SubmitButton } from "@/components/submit-button";
import type { ScanGroup } from "@/lib/wax-scan/read";
import type { ScanRow } from "@/lib/wax-scan/rows";
import { addScannedWaxes } from "./actions";

type Stage = { kind: "pick" } | { kind: "reading" } | { kind: "error"; message: string } | { kind: "rows"; rows: ScanRow[] };

// About 2,000 pixels on the long side is plenty to read a label, and keeps the
// upload near half a megabyte instead of the camera's five or more.
const LONG_SIDE = 2000;

async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, LONG_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (blob) return blob;
  } catch {
    // A browser that cannot decode it here: send it as it is, and the server says if it is too large.
  }
  return file;
}

const choice = "flex min-h-11 flex-1 items-center justify-center rounded-lg border px-4 font-semibold";

export function ScanFlow({ nothingPicked }: { nothingPicked: boolean }) {
  const [group, setGroup] = useState<ScanGroup | null>(null);
  const [stage, setStage] = useState<Stage>({ kind: "pick" });
  const camera = useRef<HTMLInputElement>(null);
  const library = useRef<HTMLInputElement>(null);

  async function send(file: File | undefined) {
    if (!file || !group) return;
    setStage({ kind: "reading" });
    const body = new FormData();
    body.set("group", group);
    const photo = await shrink(file);
    body.set("photo", photo, photo === file ? file.name : "photo.jpg");
    try {
      const res = await fetch("/api/wax-scan", { method: "POST", body });
      const json = (await res.json().catch(() => null)) as { rows?: ScanRow[]; error?: string } | null;
      if (!res.ok || !json?.rows) setStage({ kind: "error", message: json?.error ?? `Something went wrong (${res.status}). Try again.` });
      else setStage({ kind: "rows", rows: json.rows });
    } catch {
      setStage({ kind: "error", message: "Could not reach the app. Check the connection and try again." });
    }
  }

  function again() {
    setStage({ kind: "pick" });
    if (camera.current) camera.current.value = "";
    if (library.current) library.current.value = "";
  }

  if (stage.kind === "rows") return <Confirm rows={stage.rows} group={group ?? "glide"} onAgain={again} />;

  return (
    <div className="flex flex-col gap-5">
      {nothingPicked && (
        <p role="status" className="rounded-lg border border-line bg-tile px-3 py-2 text-sm">
          Nothing was chosen, so nothing was added.
        </p>
      )}

      <section className="flex flex-col gap-2">
        <h2>1. Which waxes are in the photo?</h2>
        <p className="text-sm text-muted">One photo is one group: glide waxes, or grip waxes, not both.</p>
        <div className="flex gap-2">
          {(["glide", "grip"] as const).map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={group === g}
              onClick={() => setGroup(g)}
              className={`${choice} ${group === g ? "border-accent bg-accent text-on-accent" : "border-line active:bg-tile"}`}
            >
              {g === "glide" ? "Glide waxes" : "Grip waxes"}
            </button>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h2>2. Lay them out and take the photo</h2>
        <ul className="list-disc pl-5 text-sm">
          <li>Put them on a flat, plain surface, label up, in rows, not touching.</li>
          <li>Make sure the maker, the name and the temperature range can be read on each one.</li>
          <li>Grip wax tins are small: turn each so its whole label faces the camera.</li>
          <li>Good light, no glare on shiny labels, and the camera held straight above them.</li>
          <li>Up to 20 at a time. Fewer and closer reads better.</li>
        </ul>
        {/* Two inputs: capture opens the camera at once; the other offers photos already taken. */}
        <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => send(e.target.files?.[0])} />
        <input ref={library} type="file" accept="image/*" className="hidden" onChange={(e) => send(e.target.files?.[0])} />
        <div className="flex gap-2">
          <button
            type="button"
            disabled={!group || stage.kind === "reading"}
            onClick={() => camera.current?.click()}
            className={`${choice} border-accent bg-accent text-on-accent active:opacity-70 disabled:bg-tile disabled:text-ink`}
          >
            Take a photo
          </button>
          <button
            type="button"
            disabled={!group || stage.kind === "reading"}
            onClick={() => library.current?.click()}
            className={`${choice} border-line active:bg-tile disabled:opacity-50`}
          >
            Choose a photo
          </button>
        </div>
        {!group && <p className="text-sm text-muted">Choose glide or grip first.</p>}
      </section>

      {stage.kind === "reading" && (
        <p role="status" className="rounded-lg border border-line bg-tile px-3 py-2 text-sm">
          Reading the labels… this can take up to a minute.
        </p>
      )}
      {stage.kind === "error" && (
        <p role="alert" className="rounded-lg border border-danger px-3 py-2 text-sm text-danger">
          {stage.message}
        </p>
      )}
    </div>
  );
}

/** One row per wax read: pick the right one from the list, or skip it. Nothing is saved before Add. */
export function Confirm({ rows, group, onAgain }: { rows: ScanRow[]; group: ScanGroup; onAgain: () => void }) {
  const [picked, setPicked] = useState<string[]>(rows.map((r) => r.preselect ?? ""));
  const adding = picked.filter((id, i) => id && !rows[i].options.find((o) => o.id === id)?.inBox).length;

  if (rows.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <p className="rounded-lg border border-line bg-tile px-3 py-2">
          No {group} waxes could be read in that photo. Try again closer, in better light, with the labels facing up.
        </p>
        <button type="button" onClick={onAgain} className={`${choice} border-line active:bg-tile`}>
          Scan another photo
        </button>
      </div>
    );
  }

  return (
    <form action={addScannedWaxes} className="flex flex-col gap-4">
      <p className="text-sm">
        {rows.length} {rows.length === 1 ? "wax" : "waxes"} read. Check each one: the ticked wax is what will go into your box. Pick another, or
        skip it.
      </p>
      <ol className={panel}>
        {rows.map((r, i) => {
          const chosen = r.options.find((o) => o.id === picked[i]);
          return (
            <li key={i} className="flex flex-col gap-2 p-3">
              <div>
                <p className="font-semibold">{r.read || "A label that could not be read"}</p>
                <p className="text-sm text-muted">{[r.readRange, r.where].filter(Boolean).join(" · ")}</p>
                {r.partly && <p className="text-sm text-danger">Part of this label could not be read clearly. Check it before adding.</p>}
              </div>
              <fieldset className="flex flex-col">
                <legend className="sr-only">Which wax is this?</legend>
                {r.options.map((o) => (
                  <label key={o.id} className="flex min-h-11 items-center gap-3 py-1">
                    <input
                      type="radio"
                      name={`pick-${i}`}
                      value={o.id}
                      checked={picked[i] === o.id}
                      onChange={() => setPicked((p) => p.map((v, j) => (j === i ? o.id : v)))}
                      className="size-5 shrink-0"
                    />
                    <span className="min-w-0">
                      <span className="block">{o.label}</span>
                      <span className="block text-sm text-muted">
                        {[o.range ?? "No range on the list", o.inBox ? "Already in your wax box" : null].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                  </label>
                ))}
                <label className="flex min-h-11 items-center gap-3 py-1">
                  <input
                    type="radio"
                    name={`pick-${i}`}
                    value=""
                    checked={picked[i] === ""}
                    onChange={() => setPicked((p) => p.map((v, j) => (j === i ? "" : v)))}
                    className="size-5 shrink-0"
                  />
                  <span>{r.options.length ? "None of these: skip it" : "Not on the shared list: skip it"}</span>
                </label>
              </fieldset>
              {r.options.length === 0 && r.read && (
                <Link href={`/wax-box/add?q=${encodeURIComponent(r.read.replace(" · ", " "))}`} className="inline-flex min-h-11 items-center text-sm text-link underline">
                  Search for it, or type it in, on Add a wax
                </Link>
              )}
              {chosen?.askIron && !chosen.inBox && (
                <label className="flex flex-col gap-1 text-sm font-medium">
                  Iron temperature, °C (optional)
                  <input
                    name={`iron-${chosen.id}`}
                    type="number"
                    inputMode="numeric"
                    min={80}
                    max={180}
                    step={1}
                    className="min-h-11 w-32 rounded-lg border border-line bg-surface px-3 text-base"
                  />
                  <span className="font-normal text-muted">The maker gives none on the list. Yours is used only in your own plans.</span>
                </label>
              )}
            </li>
          );
        })}
      </ol>
      <SubmitButton
        disabled={adding === 0}
        pendingLabel="Adding…"
        className="min-h-11 rounded-lg bg-accent px-4 font-semibold text-on-accent active:opacity-70 disabled:opacity-50"
      >
        {adding === 0 ? "Nothing new to add" : `Add ${adding} ${adding === 1 ? "wax" : "waxes"} to my box`}
      </SubmitButton>
      <button type="button" onClick={onAgain} className={`${choice} border-line active:bg-tile`}>
        Scan another photo
      </button>
    </form>
  );
}
