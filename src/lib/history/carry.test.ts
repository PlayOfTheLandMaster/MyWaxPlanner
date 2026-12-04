import { test } from "node:test";
import assert from "node:assert/strict";
import { carryPayload, nextDay, rewaxAdvised, rootOf } from "./carry";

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
