"use client";

import { useState } from "react";
import { btnSecondaryLink, textBox } from "@/components/ui";

/** The dates and the download. The browser adds its own time zone, as History's download does, so a day is the shop's day. */
export function DownloadJobs({ href, from, to }: { href: string; from: string; to: string }) {
  const [days, setDays] = useState({ from, to });
  const ready = days.from && days.to;
  const link = (tz?: string) => `${href}?from=${days.from}&to=${days.to}${tz ? `&tz=${encodeURIComponent(tz)}` : ""}`;
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        {(["from", "to"] as const).map((k) => (
          <label key={k} className="flex min-w-0 flex-col gap-1 text-sm font-medium">
            {k === "from" ? "Waxed from" : "To"}
            <input type="date" value={days[k]} onChange={(e) => setDays((d) => ({ ...d, [k]: e.target.value }))} className={`${textBox} min-w-0`} />
          </label>
        ))}
      </div>
      {ready ? (
        <a
          href={link()}
          download
          onClick={(e) => {
            e.currentTarget.href = link(Intl.DateTimeFormat().resolvedOptions().timeZone);
          }}
          className={btnSecondaryLink}
        >
          <span aria-hidden>⬇</span> Download wax jobs
        </a>
      ) : (
        <p className="text-sm text-muted">Choose both dates first.</p>
      )}
    </div>
  );
}
