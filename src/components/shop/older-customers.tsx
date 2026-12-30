"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { DataChart } from "@/components/data-chart";
import { fold, foldHead } from "@/components/fold";
import { textBox } from "@/components/ui";
import type { ChartPref } from "@/lib/chart/prefs";
import { CUSTOMER_SET, customerRow, type CustomerSummary } from "@/lib/shop/customers-chart";
import { findCustomers } from "@/lib/shop/find-customer";

const page = (id: string) => `/account/skiers/${id}`;

/**
 * The shop's customers with nothing in the last 24 hours, folded, as a chart
 * (the owner's request, 30 December 2026). What is typed looks through
 * everybody, or a customer listed above would read as missing.
 */
export function OlderCustomers({ all, olderIds, timeZone, accountPref }: { all: CustomerSummary[]; olderIds: string[]; timeZone: string; accountPref: ChartPref | null }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const older = useMemo(() => new Set(olderIds), [olderIds]);
  const rows = useMemo(
    () => (typed.trim() ? findCustomers(all, typed) : all.filter((c) => older.has(c.id))).map((c) => customerRow(c, timeZone)),
    [all, older, typed, timeZone],
  );
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className={`${fold} ${foldHead}`}>
        <span className="font-semibold">Older customers</span>
        <span className="text-sm text-muted">{olderIds.length}</span>
      </summary>
      {/* Drawn only while open: a shop may have thousands. Wider than the page's column, as History's chart is. */}
      {open && (
        <div className="relative left-1/2 mt-3 flex w-[min(72rem,calc(100vw-2rem))] -translate-x-1/2 flex-col gap-3 lg:w-[min(72rem,calc(100vw-16rem))]">
          <label className={`${fold} flex flex-col gap-1 p-4 text-sm font-medium`}>
            Customer ID or name
            <input
              type="search"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              maxLength={60}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              className={textBox}
            />
            <span role="status" className="font-normal text-muted">
              {typed.trim() ? `${rows.length} ${rows.length === 1 ? "customer" : "customers"} found, of all ${all.length}.` : "Part of a name or number is enough."}
            </span>
          </label>
          {rows.length > 0 && (
            <DataChart
              set={CUSTOMER_SET}
              storeKey="wax.customersChart"
              rows={rows}
              initialSort={{ key: "name", dir: "asc" }}
              fixedNote="Customer stays first."
              widths={{
                name: "min-w-36 max-w-48 break-words",
                customerId: "min-w-28 max-w-48 break-words",
                lastWaxed: "min-w-32 whitespace-nowrap",
                jobs: "min-w-24",
                skis: "min-w-28",
                added: "min-w-32 whitespace-nowrap",
                email: "min-w-48 max-w-72 break-words",
                phone: "min-w-32",
              }}
              stickyClass={(key) => (key === "name" ? "sticky left-0 z-10" : "")}
              rowHref={(r) => page(r.id)}
              renderCell={(key, cell, r) =>
                key === "name" ? (
                  <Link href={page(r.id)} className="text-link underline">
                    {cell.text}
                  </Link>
                ) : undefined
              }
              accountPref={accountPref}
            />
          )}
        </div>
      )}
    </details>
  );
}
