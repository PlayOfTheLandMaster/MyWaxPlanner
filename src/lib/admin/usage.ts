// The Admin page's sign-up and usage counts, from admin_usage(): one row an
// account, numbers only. Pure, so the sums are tested.

export type AccountUsage = {
  user_id: string;
  email: string | null;
  first_name: string | null;
  last_initial: string | null;
  joined_at: string;
  last_used: string | null;
  /** Skiers added; the account holder is not one of them. */
  skiers: number;
  skis: number;
  waxes: number;
  wax_jobs: number;
  organizations: number;
};

const DAY = 86_400_000;
const since = (iso: string | null, days: number, now: number) => iso !== null && now - Date.parse(iso) <= days * DAY;
const sum = (rows: AccountUsage[], of: (r: AccountUsage) => number) => rows.reduce((n, r) => n + of(r), 0);

export function totals(rows: AccountUsage[], now: number) {
  return {
    accounts: rows.length,
    joined30: rows.filter((r) => since(r.joined_at, 30, now)).length,
    used7: rows.filter((r) => since(r.last_used, 7, now)).length,
    skiers: sum(rows, (r) => r.skiers),
    skis: sum(rows, (r) => r.skis),
    waxes: sum(rows, (r) => r.waxes),
    waxJobs: sum(rows, (r) => r.wax_jobs),
    organizations: sum(rows, (r) => r.organizations),
  };
}
