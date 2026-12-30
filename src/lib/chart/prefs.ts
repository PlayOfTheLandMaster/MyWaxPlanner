// A chart's column choice kept on the account (`profiles.chart_prefs`, the
// owner's request of 22 December 2026): Chrome and the installed app on one
// iPad keep separate browser storage, so a choice kept only on the device
// showed in one and not the other. The device still keeps a copy, so the chart
// draws at once; the account's copy wins when a page opens.

/** The charts whose choice is kept; the keys are useColumns's `storeKey`. */
export const CHART_KEYS = ["wax.historyChart", "wax.shopHistoryChart", "wax.skiChart", "wax.adminAccounts", "wax.venuesChart", "wax.waxDetails", "wax.customersChart"] as const;
export type ChartKey = (typeof CHART_KEYS)[number];

/** Which columns show, and their order. Either may be missing; the chart's own rules fill it in. */
export type ChartPref = { columns?: string[]; order?: string[] };

const MAX_KEYS = 60;
const KEY = /^[a-z][a-z0-9_]{0,39}$/i;

export function isChartKey(key: unknown): key is ChartKey {
  return typeof key === "string" && (CHART_KEYS as readonly string[]).includes(key);
}

function keys(list: unknown): string[] | undefined {
  if (!Array.isArray(list)) return undefined;
  const kept = [...new Set(list.filter((k): k is string => typeof k === "string" && KEY.test(k)))];
  return kept.slice(0, MAX_KEYS);
}

/** One chart's saved choice, or null when the account has none for it (or it cannot be read). */
export function readChartPref(all: unknown, key: ChartKey): ChartPref | null {
  if (!all || typeof all !== "object" || Array.isArray(all)) return null;
  const raw = (all as Record<string, unknown>)[key];
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const pref: ChartPref = {};
  const columns = keys(r.columns);
  const order = keys(r.order);
  if (columns) pref.columns = columns;
  if (order) pref.order = order;
  return pref.columns || pref.order ? pref : null;
}

/** Every chart's choice with one replaced; anything stored that is not a known chart is dropped. */
export function withChartPref(all: unknown, key: ChartKey, pref: unknown): Record<string, ChartPref> {
  const next: Record<string, ChartPref> = {};
  for (const k of CHART_KEYS) {
    const p = k === key ? readChartPref({ [k]: pref }, k) : readChartPref(all, k);
    if (p) next[k] = p;
  }
  return next;
}
