"use client";

import { useEffect } from "react";
import Link from "next/link";

/**
 * What a screen shows when it could not load or a save threw: before this
 * there was no error.tsx, so a failure was Next's plain error page, and in the
 * installed app (no address bar, no back button) that was a dead end until the
 * app was closed. This says what happened in plain words, offers Try again
 * (Next's retry fetches the screen afresh) and a way to Today.
 *
 * The digest is Next's reference for the error in the server's log; the
 * message itself is hidden in production, so the reference is what the admin
 * can look up.
 */
export function ErrorScreen({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = error instanceof Error && "digest" in error ? String((error as Error & { digest?: string }).digest ?? "") : "";
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 py-6">
      <section role="alert" className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
        <h1 className="text-2xl font-bold">That didn&apos;t work</h1>
        <p>
          This screen could not be loaded, or what you just tapped could not be saved. Anything saved before is still there. It is
          usually a dropped connection: try again in a moment.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="min-h-11 rounded-lg bg-accent px-4 font-semibold text-on-accent active:opacity-70"
        >
          Try again
        </button>
        <Link href="/" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line px-4 active:bg-tile">
          Go to Today
        </Link>
        {digest && <p className="text-xs text-muted">If it keeps happening, tell the admin this reference: {digest}</p>}
      </section>
    </main>
  );
}
