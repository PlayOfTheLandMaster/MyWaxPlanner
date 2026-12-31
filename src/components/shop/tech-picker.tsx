"use client";

import Link from "next/link";
import { useState, useTransition, type ReactNode } from "react";
import { pickTech } from "@/app/(app)/tech-actions";
import { panel } from "@/components/fold";
import type { Tech } from "@/lib/shop/tech";

/**
 * Who is waxing, beside the shop's name on Today (the owner's request, 31
 * December 2026). A tap opens the staff list under the line, and a pick closes it.
 * `children` is the shop's name, so a long pair of names wraps.
 */
export function TechPicker({ tech, staff, staffHref, children }: { tech: Tech | null; staff: (Tech & { detail: string })[]; staffHref: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [picking, setPicking] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const pick = (id: string | null) => {
    setPicking(id ?? "");
    setError(undefined);
    start(async () => {
      const r = await pickTech(id).catch(() => ({ error: "The tech was not changed. Check the connection and try again." }));
      if (r.error) setError(r.error);
      else setOpen(false);
    });
  };
  const row = "flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left active:bg-tile disabled:opacity-70";
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {children}
        <button
          type="button"
          aria-expanded={open}
          aria-controls="tech-list"
          onClick={() => setOpen(!open)}
          // Plain, like the shop's name beside it: a white box with an outline stood out too much (the owner, 31 December 2026).
          className="ml-auto inline-flex min-h-11 max-w-full items-center gap-2 rounded-lg px-2 text-base active:bg-tile"
        >
          {tech ? (
            <span className="min-w-0 truncate">
              Tech: <span className="font-semibold">{tech.name}</span>
            </span>
          ) : (
            <span className="font-semibold text-link">Choose tech</span>
          )}
          <span aria-hidden className="text-muted">
            {open ? "▴" : "▾"}
          </span>
        </button>
      </div>
      {open && (
        <div id="tech-list" className={panel}>
          <p className="px-4 py-3 text-sm text-muted">{staff.length > 0 ? "Who is waxing? Their name goes on each wax job finished on this device today." : "No staff yet. Add who waxes here, then pick them on Today."}</p>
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
          {tech && (
            <button type="button" disabled={pending} onClick={() => pick(null)} className={row}>
              {pending && picking === "" ? "Clearing…" : "Nobody"}
            </button>
          )}
          <Link href={staffHref} className="flex min-h-11 items-center px-4 text-link underline active:bg-tile">
            + Add staff
          </Link>
        </div>
      )}
    </div>
  );
}
