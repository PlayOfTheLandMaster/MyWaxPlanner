"use client";

import Link from "next/link";
import { useState } from "react";
import { panel } from "@/components/fold";
import { rowClass } from "@/components/row";
import { textBox } from "@/components/ui";

/** The shop's customers by name, for one without a Customer ID to type. A box to narrow them once there are many. */
export function CustomerPick({ customers }: { customers: { id: string; name: string; customer_id: string | null; href: string }[] }) {
  const [find, setFind] = useState("");
  const key = find.trim().toLowerCase();
  const shown = customers.filter((c) => c.name.toLowerCase().includes(key));
  return (
    <div className="flex flex-col gap-3">
      {customers.length > 8 && (
        <label className="flex flex-col gap-1 text-sm font-medium">
          Find a name
          <input value={find} onChange={(e) => setFind(e.target.value)} autoComplete="off" className={textBox} />
        </label>
      )}
      <div className={panel}>
        {shown.slice(0, 50).map((c) => (
          <Link key={c.id} href={c.href} className={rowClass}>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-semibold wrap-anywhere">{c.name}</span>
              <span className="text-sm wrap-anywhere text-muted">{c.customer_id ? `Customer ID ${c.customer_id}` : "No Customer ID"}</span>
            </span>
            <span aria-hidden className="text-xl text-muted">
              ›
            </span>
          </Link>
        ))}
        {shown.length === 0 && <p className="px-4 py-3 text-sm text-muted">No customer has that name.</p>}
      </div>
      {shown.length > 50 && <p className="text-sm text-muted">The first 50 of {shown.length}. Type more of the name.</p>}
    </div>
  );
}
