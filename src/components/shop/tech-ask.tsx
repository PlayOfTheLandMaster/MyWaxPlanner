"use client";

import { useState, useTransition, type ReactNode } from "react";
import { pickTech } from "@/app/(app)/tech-actions";
import type { Tech } from "@/lib/shop/tech";

export type TechRow = Tech & { detail: string };

/**
 * The staff as rows to tap, on Today and wherever a wax job asks who is waxing.
 * `nobody` is Today's row that clears the pick; `onPicked` runs once it is kept.
 * Every button is type="button": the list also sits inside the wax job's form.
 */
export function TechRows({ tech, staff, nobody, onPicked, children }: { tech: Tech | null; staff: TechRow[]; nobody?: boolean; onPicked?: () => void; children?: ReactNode }) {
  const [error, setError] = useState<string>();
  const [picking, setPicking] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const pick = (id: string | null) => {
    setPicking(id ?? "");
    setError(undefined);
    start(async () => {
      const r = await pickTech(id).catch(() => ({ error: "The tech was not changed. Check the connection and try again." }));
      if (r.error) setError(r.error);
      else onPicked?.();
    });
  };
  const row = "flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left active:bg-tile disabled:opacity-70";
  return (
    <>
      {error && (
        <p role="alert" className="px-4 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      {staff.map((s) => (
        <button key={s.id} type="button" disabled={pending} aria-pressed={s.id === tech?.id} onClick={() => pick(s.id)} className={row}>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold wrap-anywhere">{s.name}</span>
            <span className="block text-sm text-muted">{pending && picking === s.id ? "Choosing…" : s.detail}</span>
          </span>
          {s.id === tech?.id && (
            <span aria-hidden className="font-semibold text-accent">
              ✓
            </span>
          )}
        </button>
      ))}
      {nobody && tech && (
        <button type="button" disabled={pending} onClick={() => pick(null)} className={row}>
          {pending && picking === "" ? "Clearing…" : "Nobody"}
        </button>
      )}
      {children}
    </>
  );
}
