import assert from "node:assert/strict";
import { test } from "node:test";
import { allRows } from "./all-rows";

/** A table of n rows that, like the database, never returns more than 10 at once. */
const table = (n: number, calls: number[] = []) => async (from: number, to: number) => {
  calls.push(from);
  const rows = Array.from({ length: n }, (_, i) => i);
  return { data: rows.slice(from, Math.min(to + 1, from + 10)), error: null };
};

test("every row comes back once, in order, whatever the length", async () => {
  for (const n of [0, 1, 9, 10, 11, 19, 20, 21, 35, 40]) {
    const { data } = await allRows(table(n), 10);
    assert.deepEqual(data, Array.from({ length: n }, (_, i) => i), `${n} rows`);
  }
});

test("a list within two pages takes two requests", async () => {
  const calls: number[] = [];
  await allRows(table(15, calls), 10);
  assert.deepEqual(calls, [0, 10]);
});

test("a refused page is an error, never a short list", async () => {
  const page = async (from: number) => (from === 0 ? { data: Array(10).fill(0), error: null } : { data: null, error: { message: "refused" } });
  assert.deepEqual(await allRows(page, 10), { data: null, error: { message: "refused" } });
});
