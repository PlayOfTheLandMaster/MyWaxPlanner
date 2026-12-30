// Admin → Each account as a chart (the owner's request, 29 December 2026: a
// list of accounts would grow too long to use). Its columns, its cells and
// its filters. Pure, so they are tested; accounts-chart.tsx draws them.

import { columnSet, numCell, textCell, type ChartColumn, type ChartRow } from "@/lib/chart/columns";
import { PLAN_LABELS } from "@/lib/plans/plan";
import { displayName } from "@/lib/profile/name";
import type { AccountUsage } from "./usage";

export type Account = AccountUsage & { plan: string; free: boolean; shop: boolean; labels: boolean; scan: boolean };
/** What an admin ticks on an account; the keys are account_plans' columns. */
export type AccountTicks = Pick<Account, "free" | "shop" | "labels" | "scan">;
export type AccountTickKey = keyof AccountTicks;

const ACCOUNT_COLUMNS: ChartColumn[] = [
  { key: "name", label: "Name", first: true, kind: "text" },
  { key: "free", label: "Free", first: true, kind: "number" },
  { key: "shop", label: "Shop", first: true, kind: "number" },
  { key: "labels", label: "Ski labels", first: true, kind: "number" },
  { key: "scan", label: "Label scanning", first: true, kind: "number" },
  { key: "plan", label: "Plan", first: true, kind: "text" },
  { key: "email", label: "Email", first: true, kind: "text" },
  { key: "used", label: "Last used", first: true, kind: "date" },
  { key: "joined", label: "Joined", first: true, kind: "date" },
  { key: "skis", label: "Skis", first: true, kind: "number" },
  { key: "waxes", label: "Waxes", first: true, kind: "number" },
  { key: "jobs", label: "Wax jobs", first: true, kind: "number" },
  { key: "skiers", label: "Skiers added", first: false, kind: "number" },
  { key: "organizations", label: "Organizations", first: false, kind: "number" },
];

/** Name stays on the left, where it sticks while the rest scrolls. */
export const ACCOUNT_SET = columnSet(ACCOUNT_COLUMNS, ["name"]);

/** Who an account is, by name; by email until they have entered one. */
export const accountName = (a: Pick<Account, "first_name" | "last_initial" | "email">): string =>
  a.first_name ? displayName(a.first_name, a.last_initial) : (a.email ?? "No email");

/**
 * One account's cells. `at` is the ticks to sort by, which may be older
 * than the ones shown: a row must not move the moment it is ticked.
 */
export function accountRow(a: Account, at: AccountTicks): ChartRow {
  return {
    id: a.user_id,
    cells: {
      name: textCell(accountName(a)),
      free: numCell(at.free ? 1 : 0),
      shop: numCell(at.shop ? 1 : 0),
      labels: numCell(at.labels ? 1 : 0),
      scan: numCell(at.scan ? 1 : 0),
      plan: textCell(PLAN_LABELS[a.plan] ?? PLAN_LABELS.trial),
      email: textCell(a.email),
      used: a.last_used ? { text: a.last_used, sort: Date.parse(a.last_used) } : null,
      joined: { text: a.joined_at, sort: Date.parse(a.joined_at) },
      skis: numCell(a.skis),
      waxes: numCell(a.waxes),
      jobs: numCell(a.wax_jobs),
      skiers: numCell(a.skiers),
      organizations: numCell(a.organizations),
    },
  };
}

export type AccountFilters = {
  /** Part of a name or an email. */
  text: string;
  /** Ticked kinds, "yes" and "no"; none or both means either. */
  free: string[];
  shop: string[];
  labels: string[];
  /** Ticked plan keys; none means any. */
  plans: string[];
  used: "any" | "7" | "30" | "not30";
  joined: "any" | "30";
};

export const NO_FILTERS: AccountFilters = { text: "", free: [], shop: [], labels: [], plans: [], used: "any", joined: "any" };

export const USED_LABELS: Record<AccountFilters["used"], string> = {
  any: "Any time",
  "7": "In the last 7 days",
  "30": "In the last 30 days",
  not30: "Not in the last 30 days",
};
export const JOINED_LABELS: Record<AccountFilters["joined"], string> = { any: "Any time", "30": "In the last 30 days" };

/** How many of the filters are in use. */
export const filterCount = (f: AccountFilters): number =>
  [f.text.trim() !== "", f.free.length > 0, f.shop.length > 0, f.labels.length > 0, f.plans.length > 0, f.used !== "any", f.joined !== "any"].filter(Boolean).length;

const DAY = 86_400_000;

/** Whether an account passes the filters. Ticks in one group mean any of them; the groups all apply. */
export function matches(a: Account, at: AccountTicks, f: AccountFilters, now: number): boolean {
  const within = (iso: string | null, days: number) => iso !== null && now - Date.parse(iso) <= days * DAY;
  const text = f.text.trim().toLowerCase();
  if (text && !`${accountName(a)} ${a.email ?? ""}`.toLowerCase().includes(text)) return false;
  if (f.free.length > 0 && !f.free.includes(at.free ? "yes" : "no")) return false;
  if (f.shop.length > 0 && !f.shop.includes(at.shop ? "yes" : "no")) return false;
  if (f.labels.length > 0 && !f.labels.includes(at.labels ? "yes" : "no")) return false;
  if (f.plans.length > 0 && !f.plans.includes(a.plan)) return false;
  // Never used counts as not used lately.
  if (f.used === "not30" ? within(a.last_used, 30) : f.used !== "any" && !within(a.last_used, Number(f.used))) return false;
  return f.joined === "any" || within(a.joined_at, Number(f.joined));
}
