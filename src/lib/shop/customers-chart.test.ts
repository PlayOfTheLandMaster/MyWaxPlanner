import assert from "node:assert/strict";
import { test } from "node:test";
import { customerRow, splitRecent, summarize } from "./customers-chart";

const now = new Date("2026-12-30T12:00:00Z");
const c = (id: string, added_at: string, customer_id: string | null = null) => ({ id, name: `Name ${id}`, customer_id, added_at, email: null, phone: null });
const old = "2026-12-01T12:00:00Z";

test("new, or waxed for in the last 24 hours, is recent; the newest first", () => {
  const all = summarize(
    [c("new", "2026-12-30T09:00:00Z"), c("waxed", old), c("begun", old), c("quiet", old), c("edge", "2026-12-29T11:59:00Z")],
    [
      { skier_id: "waxed", created_at: "2026-12-20T12:00:00Z", waxed_at: "2026-12-30T11:00:00Z" },
      { skier_id: "begun", created_at: "2026-12-30T10:00:00Z", waxed_at: null },
      { skier_id: "quiet", created_at: old, waxed_at: old },
    ],
    [],
  );
  const { recent, older } = splitRecent(all, now);
  assert.deepEqual(recent.map((x) => x.id), ["waxed", "begun", "new"]);
  assert.deepEqual(older.map((x) => x.id), ["quiet", "edge"]);
});

test("jobs and pairs are counted for the shop's own customers only", () => {
  const [a] = summarize(
    [c("a", old)],
    [
      { skier_id: "a", created_at: old, waxed_at: "2026-12-05T12:00:00Z" },
      { skier_id: "a", created_at: old, waxed_at: "2026-12-03T12:00:00Z" },
      { skier_id: "other", created_at: old, waxed_at: old },
      { skier_id: null, created_at: old, waxed_at: old },
    ],
    ["a", "a", null, "other"],
  );
  assert.deepEqual([a.jobs, a.skis, a.lastWaxed], [2, 2, "2026-12-05T12:00:00Z"]);
});

test("a row shows the shop's day, and IDs sort as numbers", () => {
  const row = (id: string) => customerRow(summarize([c("a", "2026-12-30T03:00:00Z", id)], [], [])[0], "America/Vancouver");
  assert.match(row("9").cells.added!.text, /29/);
  assert.equal(row("9").cells.lastWaxed, null);
  assert.ok(row("C-9").cells.customerId!.sort! < row("C-10").cells.customerId!.sort!);
});
