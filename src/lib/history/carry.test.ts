import { test } from "node:test";
import assert from "node:assert/strict";
import { carryGroups, carryPayload, carryRefusal, skiOrdinal, nextDay, pairKey, rewaxAdvised, rewaxReason, rootOf, type CarryRow } from "./carry";

test("a later day always points at the original wax job", () => {
  assert.equal(rootOf({ id: "a", carried_from: null }), "a");
  assert.equal(rootOf({ id: "c", carried_from: "a" }), "a");
});

test("days are numbered from 2, after the highest already skied", () => {
  assert.equal(nextDay([]), 2);
  assert.equal(nextDay([2, 3]), 4);
  assert.equal(nextDay([null, 2]), 3);
});

test("re-waxing is suggested after five days, or after a poor rating", () => {
  assert.equal(rewaxAdvised(3, [5, 4]), false);
  assert.equal(rewaxAdvised(6, [5]), true);
  assert.equal(rewaxAdvised(2, [2]), true);
  assert.equal(rewaxAdvised(2, [null]), false);
  assert.equal(rewaxReason(2, [2, null, null]), "your last glide rating was 2/5.");
  assert.equal(rewaxReason(2, [5, 1, 2]), "your last grip rating was 1/5 and Lasted rating was 2/5.");
  assert.equal(rewaxReason(6, [5]), "this would be day 6 on the same wax.");
  assert.equal(rewaxReason(3, [4, null, 3]), null);
});

test("the new day keeps the waxes and skis but takes today's date and venue, and nothing of the event", () => {
  const now = new Date("2026-12-05T16:00:00Z");
  const p = carryPayload(
    {
      occurred_at: "2026-12-04T16:00:00Z",
      status: "completed",
      technique: "skate",
      mode: "race",
      venue_id: "v1",
      event_name: "Loppet",
      event_distance_km: 30,
      finish_notes: "fine",
      finish_tags: ["rilled"],
      forecast_conditions_id: "f1",
      recommendation_id: "r1",
      ski_id: "s1",
      layers: [
        { zone: "glide", position: 1, layer_role: "temperature", user_product_id: "u1", product_id: "p1", custom_product: null, method: "iron", iron_temp_c: 130, passes: 2, scrape_brush_steps: null, notes: null },
      ],
    },
    "v2",
    now,
  );
  assert.equal(p.session.occurred_at, now.toISOString());
  assert.equal(p.session.venue_id, "v2");
  assert.equal(p.session.ski_id, "s1");
  assert.equal(p.session.status, "planned");
  assert.equal(p.session.event_name, null);
  assert.equal(p.session.forecast_conditions_id, null);
  assert.equal(p.layers.length, 1);
  assert.equal(p.layers[0].user_product_id, "u1");
});

const row = (o: Partial<CarryRow>): CarryRow => ({
  id: "x", occurred_at: "2026-12-03T16:00:00Z", ski_id: "k1", ski_name: "Speedmax", skier_id: null, skier_name: null,
  waxes: "Swix LF8", glide_rating: 5, grip_rating: null, carried_from: null, carry_day: null, ...o,
});

test("each pair's latest wax job, grouped by skier with the account holder first, one rated today offered again", () => {
  const rows = [
    row({ id: "a1", occurred_at: "2026-12-01T16:00:00Z" }),
    row({ id: "a2", occurred_at: "2026-12-03T16:00:00Z", carried_from: "a1", carry_day: 2 }),
    row({ id: "b", ski_id: "k2", ski_name: "Carbonlite", occurred_at: "2026-12-04T16:00:00Z" }),
    row({ id: "c", ski_id: "k3", ski_name: "Redster", skier_id: "s1", skier_name: "Anna E.", glide_rating: 2 }),
    row({ id: "d", ski_id: "k4", ski_name: "Atomic", skier_id: "s0", skier_name: "Ben K." }),
  ];
  const isToday = (iso: string) => iso.startsWith("2026-12-04");
  const groups = carryGroups(rows, isToday, new Map([["a1", [2]]]), "Finn P.");
  assert.deepEqual(groups.map((g) => g.name), ["Finn P.", "Anna E.", "Ben K."]);
  assert.deepEqual(
    groups[0].pairs.map((p) => [p.row.id, p.nextDay, p.again]),
    [["b", 2, 1], ["a2", 3, 0]],
    "the newest day of the pair, and Carbonlite, rated today, as a second ski",
  );
  assert.equal(groups[1].pairs[0].rewax, true, "a rating of 2 suggests re-waxing");
});

test("a pair with an unrated session today is not offered again", () => {
  const rows = [
    row({ id: "a1", occurred_at: "2026-12-04T16:00:00Z" }),
    row({ id: "a2", occurred_at: "2026-12-05T16:00:00Z", carried_from: "a1", carry_day: 2 }),
    row({ id: "b", ski_id: "k2", ski_name: "Carbonlite", occurred_at: "2026-12-05T16:00:00Z" }),
  ];
  const isToday = (iso: string) => iso.startsWith("2026-12-06");
  // Today's day 3 on Speedmax is planned, not rated: it is not among the (rated) rows.
  const groups = carryGroups(rows, isToday, new Map([["a1", [2, 3]]]), "Finn P.", new Set([pairKey({ skier_id: null, ski_id: "k1" })]));
  assert.deepEqual(groups[0].pairs.map((p) => p.row.id), ["b"]);
});

test("a later day is refused on a wax job the pair was re-waxed after, or with a session today", () => {
  const isToday = (iso: string) => iso.startsWith("2026-12-06");
  const rows = [
    { id: "nov29", occurred_at: "2026-11-29T23:00:00Z", carried_from: null },
    { id: "dec4", occurred_at: "2026-12-04T15:38:00Z", carried_from: null },
    { id: "dec5", occurred_at: "2026-12-05T19:41:00Z", carried_from: "dec4" },
  ];
  assert.deepEqual(carryRefusal("nov29", rows[0].occurred_at, rows, isToday), { reason: "rewaxed" });
  assert.equal(carryRefusal("dec4", rows[1].occurred_at, rows, isToday), null);
  const withToday = [...rows, { id: "d3", occurred_at: "2026-12-06T16:56:00Z", carried_from: "dec4" }];
  assert.deepEqual(carryRefusal("dec4", rows[1].occurred_at, withToday, isToday), { reason: "today", sessionId: "d3" });
  // Rated already: a second ski today is allowed, but never on a day recorded afterwards.
  const ratedToday = [...rows, { id: "d3", occurred_at: "2026-12-06T16:56:00Z", carried_from: "dec4", status: "completed" }];
  assert.equal(carryRefusal("dec4", rows[1].occurred_at, ratedToday, isToday), null);
  assert.deepEqual(carryRefusal("dec4", rows[1].occurred_at, ratedToday, isToday, "2026-12-06T07:00:00Z"), { reason: "today", sessionId: "d3" });
  assert.equal(skiOrdinal(2), "second");
});

test("a day recorded afterwards ignores a re-wax after it", () => {
  const rows = [
    { id: "nov29", occurred_at: "2026-11-29T23:00:00Z", carried_from: null },
    { id: "dec4", occurred_at: "2026-12-04T15:38:00Z", carried_from: null },
  ];
  const onDec2 = (iso: string) => iso.startsWith("2026-12-02");
  // 2 December, before the 4 December re-wax: the 29 November wax was still on.
  assert.equal(carryRefusal("nov29", rows[0].occurred_at, rows, onDec2, "2026-12-02T00:00:00Z"), null);
  // 5 December, after it: refused.
  const onDec5 = (iso: string) => iso.startsWith("2026-12-05");
  assert.deepEqual(carryRefusal("nov29", rows[0].occurred_at, rows, onDec5, "2026-12-05T00:00:00Z"), { reason: "rewaxed" });
});

test("a wax that lasted poorly is re-waxed sooner", () => {
  const row: CarryRow = {
    id: "a", occurred_at: "2026-12-05T10:00:00Z", ski_id: "s", ski_name: "Speedmax", skier_id: null, skier_name: null,
    waxes: "Green", glide_rating: 4, grip_rating: null, durability_rating: 2, carried_from: null, carry_day: null,
  };
  const [g] = carryGroups([row], () => false, new Map(), "Finn P.");
  assert.equal(g?.pairs[0]?.rewax, true);
});
