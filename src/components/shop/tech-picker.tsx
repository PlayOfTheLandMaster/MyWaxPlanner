"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { panel } from "@/components/fold";
import type { Tech } from "@/lib/shop/tech";
import { TechRows, type TechRow } from "./tech-ask";

/**
 * Who is waxing, beside the shop's name on Today (the owner's request, 31
 * December 2026). A tap opens the staff list under the line, and a pick closes it.
 * `children` is the shop's name, so a long pair of names wraps.
 */
export function TechPicker({ tech, staff, staffHref, children }: { tech: Tech | null; staff: TechRow[]; staffHref: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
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
          <TechRows tech={tech} staff={staff} nobody onPicked={() => setOpen(false)}>
            <Link href={staffHref} className="flex min-h-11 items-center px-4 text-link underline active:bg-tile">
              + Add staff
            </Link>
          </TechRows>
        </div>
      )}
    </div>
  );
}
