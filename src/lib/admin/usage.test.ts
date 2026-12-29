import { test } from "node:test";
import assert from "node:assert/strict";
import { totals, type AccountUsage } from "./usage";

const now = Date.parse("2026-12-22T18:00:00Z");
const row = (o: Partial<AccountUsage>): AccountUsage => ({
  user_id: "u",
  email: "a@example.com",
  first_name: null,
  last_initial: null,
  joined_at: "2026-01-01T00:00:00Z",
  last_used: null,
  skiers: 0,
  skis: 0,
  waxes: 0,
  wax_jobs: 0,
  organizations: 0,
  ...o,
});

test("totals", () => {
  const t = totals(
    [
      row({ joined_at: "2026-12-10T00:00:00Z", last_used: "2026-12-22T17:00:00Z", skiers: 2, skis: 8, waxes: 20, wax_jobs: 5, organizations: 1 }),
      row({ last_used: "2026-12-10T00:00:00Z", skis: 1 }),
      row({}),
    ],
    now,
  );
  assert.deepEqual(t, { accounts: 3, joined30: 1, used7: 1, skiers: 2, skis: 9, waxes: 20, waxJobs: 5, organizations: 1 });
});
