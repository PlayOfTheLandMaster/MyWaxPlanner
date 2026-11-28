"use client";

import { useRef, useState, useTransition } from "react";
import { discardCataloguePhoto, uploadCataloguePhoto } from "@/lib/wax-box/photo-upload";
import { setCataloguePhoto } from "../actions";

/**
 * Picture for everyone: the admin's own photo of a shared wax, shown to every
 * skier who searches for it or has it in their box without a photo of their
 * own. Only drawn for an admin; the bucket's policies and set_catalogue_photo
 * refuse anyone else. Saves as soon as it is picked, like the Photo card.
 * Never a maker's product photo: those are the maker's.
 */
export function CataloguePhoto({ productId, url, name }: { productId: string; url: string | null; name: string }) {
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
    const up = await uploadCataloguePhoto(file, productId);
    if ("error" in up) {
      setError(up.error);
    } else {
      const message = await setCataloguePhoto(productId, up.path).catch(() => "Could not save it. Reload the page and try again.");
      if (message) {
        await discardCataloguePhoto(up.path);
        setError(message);
      } else setDone("Saved. Everyone who finds this wax sees it.");
    }
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4" aria-labelledby="catalogue-photo">
      <h2 id="catalogue-photo" className="font-semibold">
        Picture for everyone
      </h2>
      <p className="text-sm text-muted">
        As the admin, you can give this shared wax a picture. Everyone sees it when they search for the wax, and in their box until they add a
        photo of their own. Use your own photo, not one from the maker&apos;s website.
      </p>
      {url && (
        // eslint-disable-next-line @next/next/no-img-element -- a signed, short-lived URL from a private bucket
        <img src={url} alt={`The ${name} container`} className="max-h-[70vh] w-full rounded-lg bg-tile object-contain" />
      )}
      <div className="grid grid-cols-2 gap-2">
        <label className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-line px-4 text-sm active:bg-tile">
          {busy ? "Uploading…" : url ? "Change picture" : "Add a picture"}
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
                const message = await setCataloguePhoto(productId, null).catch(() => "Could not remove it. Reload the page and try again.");
                if (message) setError(message);
                else setDone("Picture removed for everyone.");
              })
            }
            className="min-h-11 rounded-lg border border-line px-4 text-sm text-danger active:bg-tile"
          >
            Remove picture
          </button>
        )}
      </div>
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
    </section>
  );
}
