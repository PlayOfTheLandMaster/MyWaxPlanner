"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { textBox } from "@/components/ui";

/**
 * A pull-down that changes one part of the address and draws the page again
 * (the day skied, the venue): what the page lists, and that day's weather,
 * follow from it on the server. Empty means the part is removed.
 */
export function NavSelect({
  label,
  name,
  value,
  options,
}: {
  label: string;
  name: string;
  value: string;
  options: { value: string; label: string }[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      <select
        value={value}
        onChange={(e) => {
          const u = new URL(window.location.href);
          if (e.target.value) u.searchParams.set(name, e.target.value);
          else u.searchParams.delete(name);
          start(() => router.replace(`${u.pathname}${u.search}`, { scroll: false }));
        }}
        className={textBox}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {pending && <span className="font-normal text-muted">Loading…</span>}
    </label>
  );
}
