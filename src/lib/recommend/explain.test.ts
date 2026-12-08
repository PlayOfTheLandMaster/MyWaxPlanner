import { test } from "node:test";
import assert from "node:assert/strict";
import type { Conditions, LayerPlan, Pick } from "./engine";
import { matchedOnText, shortfallText } from "./explain";

const c = (over: Partial<Conditions> = {}): Conditions => ({
  snow_temp_c: -3,
  snow_temp_estimated: true,
  air_temp_c: 2,
  snow_type: null,
  snow_humidity_band: null,
  air_humidity_band: null,
  new_snow_cm: null,
  ...over,
});
const pick = (over: Partial<Pick> = {}): Pick => ({ product: { id: "p" } as Pick["product"], score: 0.9, fit: "great", reasons: [], ...over });
const layer = (over: Partial<LayerPlan> = {}): LayerPlan => ({
  role: "temperature",
  zone: "glide",
  categories: ["hydrocarbon"],
  pick: pick({ basis: "air", t: 2, inRange: true }),
  boxFits: true,
  market: [],
  note: null,
  ...over,
});

test("air by default, and the estimate is said not to count", () => {
  assert.equal(
    matchedOnText(c(), [layer()]),
    "Matched on the air temperature, +2 °C, against the range printed on each wax. The snow temperature (−3 °C) is the forecast's estimate, so it isn't used: measure the snow and save it in Today's Skiing Conditions to match on snow.",
  );
});

test("measured snow: snow when every wax has a snow range, both when some do, air when none do", () => {
  const measured = c({ snow_temp_c: -4.24, snow_temp_estimated: false });
  assert.equal(matchedOnText(measured, [layer({ pick: pick({ basis: "snow", t: -4.24 }) })]), "Matched on the snow temperature you measured, −4.2 °C.");
  assert.match(
    matchedOnText(measured, [layer({ pick: pick({ basis: "snow" }) }), layer({ role: "kick", pick: pick({ basis: "air" }) })])!,
    /for waxes with a snow range; the others on the air, \+2 °C/,
  );
  assert.match(matchedOnText(measured, [layer()])!, /none of these waxes has a snow range/);
});

test("no air in the forecast: the estimated snow; no temperature at all: nothing to say", () => {
  assert.equal(matchedOnText(c({ air_temp_c: null }), [layer()]), "Matched on the estimated snow temperature, −3 °C: the forecast has no air temperature.");
  assert.equal(matchedOnText(c({ air_temp_c: null, snow_temp_c: null }), [layer()]), null);
});

test("a box with nothing in range leads with the shared waxes that cover today", () => {
  const off = pick({ basis: "air", t: -12, inRange: false, score: 0.4 });
  const covering = [pick({ basis: "air", t: -12, inRange: true }), pick({ basis: "air", t: -12, inRange: true })];
  assert.equal(shortfallText(layer({ pick: off, boxFits: false, market: covering })), "Nothing in your box covers −12 °C air; these 2 waxes from the shared list do.");
  assert.equal(shortfallText(layer({ pick: null, boxFits: false, market: covering.slice(0, 1) })), "Nothing suitable in your box. This wax from the shared list covers −12 °C air.");
  assert.equal(shortfallText(layer()), null);
  assert.equal(shortfallText(layer({ pick: off, boxFits: false, market: [] })), null);
});

test("the matched-on line names the session's low and high when known", () => {
  const t = matchedOnText(c({ snow_temp_c: null, air_temp_c: -4, air_temp_min_c: -9, air_temp_max_c: -2 }), [layer()]);
  assert.equal(t, "Matched on the air temperature, −4 °C (−9 °C to −2 °C over the session), against the range printed on each wax.");
});
