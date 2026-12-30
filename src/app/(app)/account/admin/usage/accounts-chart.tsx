"use client";

import { useMemo, useState } from "react";
import { DataChart } from "@/components/data-chart";
import { LocalTime } from "@/components/local-time";
import { textBox } from "@/components/ui";
import {
  ACCOUNT_SET, accountName, accountRow, filterCount, JOINED_LABELS, matches, NO_FILTERS, USED_LABELS, type Account, type AccountFilters, type AccountTicks,
} from "@/lib/admin/accounts-chart";
import type { ChartPref } from "@/lib/chart/prefs";
import { PLAN_LABELS } from "@/lib/plans/plan";
import { AccountTick } from "./account-tick";

const ticksNow = (accounts: Account[]) => new Map<string, AccountTicks>(accounts.map((a) => [a.user_id, { free: a.free, shop: a.shop, labels: a.labels, scan: a.scan }]));

/**
 * Every account in one chart, drawn as History is, with its filters. All the
 * accounts are already on the page, so a filter works as it is tapped.
 *
 * `settled` is each tick as it was when a filter or the sort last changed. The
 * rows are filtered and sorted by that, so ticking one down a list never moves
 * the next one under the finger.
 */
export function AccountsChart({ accounts, now, accountPref }: { accounts: Account[]; now: number; accountPref: ChartPref | null }) {
  const [f, setF] = useState<AccountFilters>(NO_FILTERS);
  const [settled, setSettled] = useState(() => ticksNow(accounts));
  const change = (next: Partial<AccountFilters>) => {
    setF({ ...f, ...next });
    setSettled(ticksNow(accounts));
  };
  const flip = (list: string[], key: string) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);

  const byId = useMemo(() => new Map(accounts.map((a) => [a.user_id, a])), [accounts]);
  const rows = useMemo(() => {
    const at = (a: Account) => settled.get(a.user_id) ?? a;
    return accounts.filter((a) => matches(a, at(a), f, now)).map((a) => accountRow(a, at(a)));
  }, [accounts, settled, f, now]);
  const n = filterCount(f);

  return (
    <div className="flex flex-col gap-3">
      <p className="hidden rounded-lg bg-tile px-3 py-2 text-sm portrait:max-sm:block">
        <span aria-hidden>⟲ </span>Turn your phone sideways to see more columns.
      </p>
      <details className="rounded-xl border border-line bg-surface">
        <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-4 font-semibold">
          <span>Filter{n > 0 ? ` (${n})` : ""}</span>
          <span className="text-sm font-normal text-muted" aria-live="polite">
            · {n > 0 ? `${rows.length} of ${accounts.length} accounts` : `${accounts.length} accounts`}
          </span>
          {n > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault(); // Clearing must not open or shut the fold it sits on.
                change(NO_FILTERS);
              }}
              className="ml-auto min-h-11 px-1 text-sm font-normal text-link underline"
            >
              Clear
            </button>
          )}
        </summary>
        <div className="flex flex-col gap-4 px-4 pb-4">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Name or email
            <input type="search" value={f.text} onChange={(e) => change({ text: e.target.value })} autoCapitalize="off" className={`${textBox} font-normal`} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
            <Group title="Free account">
              {[["yes", "Free"], ["no", "Not free"]].map(([k, label]) => (
                <Tick key={k} label={label} checked={f.free.includes(k)} onChange={() => change({ free: flip(f.free, k) })} />
              ))}
            </Group>
            <Group title="Shop">
              {[["yes", "Shops"], ["no", "Not shops"]].map(([k, label]) => (
                <Tick key={k} label={label} checked={f.shop.includes(k)} onChange={() => change({ shop: flip(f.shop, k) })} />
              ))}
            </Group>
            <Group title="Ski labels">
              {[["yes", "Can make them"], ["no", "Cannot"]].map(([k, label]) => (
                <Tick key={k} label={label} checked={f.labels.includes(k)} onChange={() => change({ labels: flip(f.labels, k) })} />
              ))}
            </Group>
            <Group title="Plan">
              {Object.entries(PLAN_LABELS).map(([k, label]) => (
                <Tick key={k} label={label} checked={f.plans.includes(k)} onChange={() => change({ plans: flip(f.plans, k) })} />
              ))}
            </Group>
            <Group title="Last used">
              {(Object.keys(USED_LABELS) as AccountFilters["used"][]).sort(anyFirst).map((k) => (
                <Tick key={k} radio="used" label={USED_LABELS[k]} checked={f.used === k} onChange={() => change({ used: k })} />
              ))}
            </Group>
            <Group title="Joined">
              {(Object.keys(JOINED_LABELS) as AccountFilters["joined"][]).sort(anyFirst).map((k) => (
                <Tick key={k} radio="joined" label={JOINED_LABELS[k]} checked={f.joined === k} onChange={() => change({ joined: k })} />
              ))}
            </Group>
          </div>
        </div>
      </details>
      <DataChart
        set={ACCOUNT_SET}
        storeKey="wax.adminAccounts"
        rows={rows}
        initialSort={{ key: "used", dir: "desc" }}
        onSort={() => setSettled(ticksNow(accounts))}
        fixedNote="Name stays first."
        widths={{
          name: "min-w-32 max-w-40 break-words", free: "min-w-20", shop: "min-w-20", labels: "min-w-28", scan: "min-w-32", plan: "min-w-28", email: "min-w-56 whitespace-nowrap",
          used: "min-w-36 whitespace-nowrap", joined: "min-w-36 whitespace-nowrap", skis: "min-w-20", waxes: "min-w-20", jobs: "min-w-24 whitespace-nowrap",
        }}
        stickyClass={(key) => (key === "name" ? "sticky left-0 z-10" : "")}
        renderCell={(key, cell, r) => {
          if (key === "used" || key === "joined") return <LocalTime iso={cell.text} format="date" />;
          const a = byId.get(r.id);
          return (key === "free" || key === "shop" || key === "labels" || key === "scan") && a ? <AccountTick userId={a.user_id} tick={key} value={a[key]} who={a.email ?? accountName(a)} /> : undefined;
        }}
        accountPref={accountPref}
      />
      {rows.length === 0 && <p className="rounded-xl border border-line bg-surface p-4 text-sm">No accounts match. Clear the filter to see them all.</p>}
    </div>
  );
}

// JavaScript lists number-like keys first, which put "Any time" below the days.
const anyFirst = (a: string, b: string) => Number(b === "any") - Number(a === "any");

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

function Tick({ label, checked, onChange, radio }: { label: string; checked: boolean; onChange: () => void; radio?: string }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm active:bg-tile">
      <input type={radio ? "radio" : "checkbox"} name={radio} checked={checked} onChange={onChange} className="size-5" />
      {label}
    </label>
  );
}
