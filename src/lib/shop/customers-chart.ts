// A shop's Customers page (the owner's request, 30 December 2026): whoever is new
// or had a wax job in the last 24 hours is listed, and everyone else is in a
// folded chart. Pure, so it is tested; components/shop/older-customers.tsx draws it.

import { columnSet, numCell, textCell, type Cell, type ChartColumn, type ChartRow } from "@/lib/chart/columns";
import type { ShopCustomer } from "./find-customer";

export type CustomerEntry = ShopCustomer & { added_at: string; email: string | null; phone: string | null };
export type JobTimes = { skier_id: string | null; created_at: string; waxed_at: string | null };
export type CustomerSummary = CustomerEntry & {
  jobs: number;
  skis: number;
  lastWaxed: string | null;
  /** When something last happened: added to the shop, or a wax job begun or finished. */
  lastActive: string;
};

export const RECENT_HOURS = 24;

const later = (a: string | null, b: string | null) => (!a ? b : !b ? a : Date.parse(b) > Date.parse(a) ? b : a);

/** Each customer with their wax jobs and pairs counted. `skis` is the owner of each pair. */
export function summarize(customers: CustomerEntry[], jobs: JobTimes[], skis: (string | null)[]): CustomerSummary[] {
  const byId = new Map<string, CustomerSummary>(customers.map((c) => [c.id, { ...c, jobs: 0, skis: 0, lastWaxed: null, lastActive: c.added_at }]));
  for (const j of jobs) {
    const c = byId.get(j.skier_id ?? "");
    if (!c) continue;
    c.jobs += 1;
    c.lastWaxed = later(c.lastWaxed, j.waxed_at);
    c.lastActive = later(later(c.lastActive, j.created_at), j.waxed_at)!;
  }
  for (const owner of skis) {
    const c = byId.get(owner ?? "");
    if (c) c.skis += 1;
  }
  return [...byId.values()];
}

/** The last 24 hours' customers, newest first, and everyone else. A time ahead of now still counts as recent. */
export function splitRecent(all: CustomerSummary[], now: Date): { recent: CustomerSummary[]; older: CustomerSummary[] } {
  const since = now.getTime() - RECENT_HOURS * 3_600_000;
  const isRecent = (c: CustomerSummary) => Date.parse(c.lastActive) >= since;
  return {
    recent: all.filter(isRecent).sort((a, b) => Date.parse(b.lastActive) - Date.parse(a.lastActive)),
    older: all.filter((c) => !isRecent(c)),
  };
}

const CUSTOMER_COLUMNS: ChartColumn[] = [
  { key: "name", label: "Customer", first: true, kind: "text" },
  { key: "customerId", label: "Customer ID", first: true, kind: "text" },
  { key: "lastWaxed", label: "Last waxed", first: true, kind: "date" },
  { key: "jobs", label: "Wax jobs", first: true, kind: "number" },
  { key: "skis", label: "Pairs of skis", first: true, kind: "number" },
  { key: "added", label: "Added", first: false, kind: "date" },
  { key: "email", label: "Email", first: false, kind: "text" },
  { key: "phone", label: "Phone", first: false, kind: "text" },
];

/** The name stays on the left, where it sticks while the rest scrolls. */
export const CUSTOMER_SET = columnSet(CUSTOMER_COLUMNS, ["name"]);

/** Numbers sort as numbers: 9 before 10, and 0042 beside 42. */
const idCell = (v: string | null): Cell => (v ? { text: v, sort: v.toLowerCase().replace(/\d+/g, (d) => d.padStart(20, "0")) } : null);

/** "Dec 12, 2026", on the shop's own day. */
export const shortDay = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "short", day: "numeric", timeZone }).format(new Date(iso));

export function customerRow(c: CustomerSummary, timeZone: string): ChartRow {
  const day = (iso: string | null): Cell => (iso ? { text: shortDay(iso, timeZone), sort: Date.parse(iso) } : null);
  return {
    id: c.id,
    cells: {
      name: textCell(c.name),
      customerId: idCell(c.customer_id),
      lastWaxed: day(c.lastWaxed),
      jobs: numCell(c.jobs),
      skis: numCell(c.skis),
      added: day(c.added_at),
      email: textCell(c.email),
      phone: textCell(c.phone),
    },
  };
}
