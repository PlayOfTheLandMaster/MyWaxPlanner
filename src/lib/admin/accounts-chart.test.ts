import assert from "node:assert/strict";
import { test } from "node:test";
import { accountRow, filterCount, matches, NO_FILTERS, type Account, type AccountFilters } from "./accounts-chart";

const now = Date.parse("2026-12-29T18:00:00Z");
const account = (o: Partial<Account>): Account => ({
  user_id: "u", email: "anna@example.com", first_name: "Anna", last_initial: "S", joined_at: "2026-10-01T00:00:00Z", last_used: null,
  skiers: 0, skis: 0, waxes: 0, wax_jobs: 0, organizations: 0, plan: "trial", free: false, shop: false, labels: false, scan: false, ...o,
});
const passes = (o: Partial<Account>, f: Partial<AccountFilters>) => {
  const a = account(o);
  return matches(a, a, { ...NO_FILTERS, ...f }, now);
};

test("no filters lets everyone through", () => {
  assert.ok(passes({}, {}));
  assert.equal(filterCount(NO_FILTERS), 0);
});

test("the search reads the name and the email, whatever the capitals", () => {
  assert.ok(passes({}, { text: " ANNA s" }));
  assert.ok(passes({}, { text: "example" }));
  assert.ok(!passes({}, { text: "bob" }));
});

test("free and plan ticks", () => {
  assert.ok(passes({ free: true }, { free: ["yes"] }));
  assert.ok(!passes({ free: true }, { free: ["no"] }));
  assert.ok(passes({ free: true }, { free: ["yes", "no"] }));
  assert.ok(passes({ plan: "club" }, { plans: ["club", "shop"] }));
  assert.ok(!passes({ plan: "trial" }, { plans: ["club", "shop"] }));
});

test("shop is its own tick, and its own filter", () => {
  assert.ok(passes({ shop: true }, { shop: ["yes"] }) && !passes({ labels: true }, { shop: ["yes"] }));
  assert.equal(filterCount({ ...NO_FILTERS, shop: ["no"] }), 1);
});

test("ski labels is its own tick, and its own filter", () => {
  assert.ok(passes({ labels: true }, { labels: ["yes"] }) && !passes({ free: true }, { labels: ["yes"] }));
  assert.equal(filterCount({ ...NO_FILTERS, labels: ["no"] }), 1);
  assert.equal(accountRow(account({}), { free: false, shop: false, labels: true, scan: false }).cells.labels?.sort, 1);
});

test("a tick just made does not move or hide its row", () => {
  const a = account({ free: true });
  assert.ok(matches(a, { free: false, shop: false, labels: false, scan: false }, { ...NO_FILTERS, free: ["no"] }, now));
  assert.equal(accountRow(a, { free: false, shop: false, labels: false, scan: false }).cells.free?.sort, 0);
});

test("last used and joined", () => {
  const lately = { last_used: "2026-12-27T00:00:00Z" };
  const older = { last_used: "2026-12-10T00:00:00Z" };
  assert.ok(passes(lately, { used: "7" }) && !passes(older, { used: "7" }) && passes(older, { used: "30" }));
  assert.ok(!passes(older, { used: "not30" }) && passes({}, { used: "not30" }), "never used counts as not lately");
  assert.ok(!passes({}, { used: "30" }));
  assert.ok(!passes({}, { joined: "30" }) && passes({ joined_at: "2026-12-20T00:00:00Z" }, { joined: "30" }));
});

test("a person with no name is shown by email, and nothing used is a blank", () => {
  const cells = accountRow(account({ first_name: null, last_initial: null }), account({})).cells;
  assert.equal(cells.name?.text, "anna@example.com");
  assert.equal(cells.used, null);
  assert.equal(cells.skis?.text, "0");
});
