// The seeder's vocabularies must match the database's, or a load would pass
// `--check` and then fail part-way through. This reads the migration that
// defines them and compares.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  FLUORO_STATUSES,
  HUMIDITY_BANDS,
  LAYER_ROLES,
  PRODUCT_CATEGORIES,
  PRODUCT_FORMS,
  SNOW_TYPES,
  TEMPERATURE_BASES,
} from "./vocab";

const sql = readFileSync(
  join(process.cwd(), "supabase/migrations/20261115000000_initial_schema.sql"),
  "utf8",
);

/** The quoted words in the first block of SQL that follows `marker`, up to `end`. */
function quotedAfter(marker: string, end: string): string[] {
  const start = sql.indexOf(marker);
  assert.ok(start >= 0, `marker not found: ${marker}`);
  const stop = sql.indexOf(end, start + marker.length);
  const block = sql.slice(start + marker.length, stop);
  return [...block.replace(/--[^\n]*/g, "").matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
}

const sorted = (xs: readonly string[]) => [...xs].sort();

// The category list has since been replaced by a later migration (grip_tape, 20261239000000): read the newest one.
const LATER_CATEGORIES = "add constraint products_category_check check (category in (";
const newestCategories = readdirSync(join(process.cwd(), "supabase/migrations"))
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => readFileSync(join(process.cwd(), "supabase/migrations", f), "utf8"))
  .filter((text) => text.includes(LATER_CATEGORIES))
  .pop();

test("product categories match the database", () => {
  const words = newestCategories
    ? (() => {
        const start = newestCategories.indexOf(LATER_CATEGORIES) + LATER_CATEGORIES.length;
        const block = newestCategories.slice(start, newestCategories.indexOf("))", start));
        return [...block.replace(/--[^\n]*/g, "").matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
      })()
    : quotedAfter("category text not null check (category in (", "))");
  assert.deepEqual(sorted(words), sorted(PRODUCT_CATEGORIES));
});

test("product forms match the database", () => {
  assert.deepEqual(sorted(quotedAfter("form text check (form in (", "))")), sorted(PRODUCT_FORMS));
});

test("snow types match the database", () => {
  assert.deepEqual(sorted(quotedAfter("select value in (", ");")), sorted(SNOW_TYPES));
});

test("layer roles match the database", () => {
  assert.deepEqual(sorted(quotedAfter("select coalesce(bool_and(v in (", "))")), sorted(LAYER_ROLES));
});

test("enums match the database", () => {
  assert.deepEqual(quotedAfter("create type public.humidity_band as enum (", ")"), [...HUMIDITY_BANDS]);
  // Later migrations add to fluoro_status with "alter type ... add value" (not_applicable, 20261261000000).
  const added = readdirSync(join(process.cwd(), "supabase/migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .flatMap((f) => [...readFileSync(join(process.cwd(), "supabase/migrations", f), "utf8").matchAll(/alter type public\.fluoro_status add value(?: if not exists)? '([a-z_]+)'/g)])
    .map((m) => m[1]);
  assert.deepEqual([...quotedAfter("create type public.fluoro_status as enum (", ")"), ...added], [...FLUORO_STATUSES]);
  assert.deepEqual(quotedAfter("create type public.temperature_basis as enum (", ")"), [...TEMPERATURE_BASES]);
});
