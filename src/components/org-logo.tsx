"use client";

import { useIsShop } from "@/components/shop/say";
import { useRef, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { LOGO_TYPES, logoProblem } from "@/lib/organizations/logo";
import { setOrganizationLogo } from "@/app/(app)/account/organizations/actions";

/**
 * An organization's logo on its Details: shown on the feedback page its
 * skiers open from a link. Saved as soon as it is picked, like a skier's
 * photo. Kept as the file was (no shrinking), so a PNG keeps its transparency.
 */
export function OrgLogo({ organizationId, userId, url }: { organizationId: string; userId: string; url: string | null }) {
  const shop = useIsShop();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  async function upload(file: File | undefined) {
    if (!file) return;
    setError(null);
    setDone(null);
    const problem = logoProblem(file);
    if (problem) {
      setError(problem);
      if (input.current) input.current.value = "";
      return;
    }
    setBusy(true);
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `${userId}/${organizationId}/${crypto.randomUUID()}.${ext}`;
    const supabase = createClient();
    const up = await supabase.storage.from("org-logos").upload(path, file, { contentType: file.type });
    if (up.error) {
      setError(`Could not upload the logo: ${up.error.message}`);
    } else {
      const message = await setOrganizationLogo(organizationId, path).catch(() => "Could not save it. Reload the page and try again.");
      if (message) {
        await supabase.storage.from("org-logos").remove([path]);
        setError(message);
      } else setDone("Logo saved.");
    }
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold">Logo</h3>
      {url && (
        // eslint-disable-next-line @next/next/no-img-element -- a public logo the account uploaded, shown as it is
        <img src={url} alt="" className="max-h-24 max-w-full self-start rounded-lg border border-line bg-white object-contain p-2" />
      )}
      <div className="flex flex-wrap gap-2">
        <label className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-line px-4 text-sm active:bg-tile">
          {busy ? "Uploading…" : url ? "Change logo" : "Add a logo"}
          <input
            ref={input}
            type="file"
            accept={LOGO_TYPES.join(",")}
            disabled={busy}
            onChange={(e) => upload(e.target.files?.[0])}
            className="sr-only"
          />
        </label>
        {url && (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              startTransition(async () => {
                setDone(null);
                setError(null);
                const message = await setOrganizationLogo(organizationId, null).catch(
                  () => "Could not remove it. Reload the page and try again.",
                );
                if (message) setError(message);
                else setDone("Logo removed.");
              })
            }
            className="min-h-11 rounded-lg border border-line px-4 text-sm text-danger active:bg-tile"
          >
            Remove logo
          </button>
        )}
      </div>
      {!done && (
        <p className="text-xs text-muted">
          PNG, JPG or WebP, up to 2 MB.{" "}
          {shop
            ? "Shown on Today and on the page your ski labels open, so anyone who scans one can see it."
            : "Shown at the top of the feedback page your skiers open from a link, so anyone with that link can see it."}
        </p>
      )}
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
  );
}
