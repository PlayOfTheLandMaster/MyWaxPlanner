// The plan's own words about how it chose (the workflow review): which
// temperature the waxes were matched on, and, when nothing in the box covers
// today, what would. Pure, so the sentences are tested; the planner shows them.

import { TEMP_CRITICAL, type Conditions, type LayerPlan } from "./engine";

const deg = (n: number) => {
  const r = Math.round(n * 10) / 10;
  return `${r > 0 ? "+" : ""}${r}`.replace("-", "−") + " °C";
};

/**
 * One line under "Recommended" (it was "Your plan"): which temperature the picks were matched on,
 * and why. Air unless the skier measured the snow and the wax has a snow
 * range (temperatureBasis); the line says so, and how to match on snow.
 */
export function matchedOnText(c: Conditions, layers: LayerPlan[]): string | null {
  const bases = layers
    .filter((l) => TEMP_CRITICAL.includes(l.role))
    .flatMap((l) => [l.pick, ...l.market])
    .map((p) => p?.basis)
    .filter((b) => b !== undefined);
  const measured = c.snow_temp_c !== null && c.snow_temp_estimated === false;
  const air = c.air_temp_c;
  const snow = c.snow_temp_c;
  // The session's spread, when known: waxes are judged over it (scoreProduct).
  const lo = c.air_temp_min_c ?? null;
  const hi = c.air_temp_max_c ?? null;
  const airText = (a: number) => (lo !== null && hi !== null && hi > lo ? `${deg(a)} (${deg(lo)} to ${deg(hi)} over the session)` : deg(a));

  if (measured && snow !== null) {
    if (bases.length > 0 && bases.every((b) => b === "snow")) return `Matched on the snow temperature you measured, ${deg(snow)}.`;
    if (bases.includes("snow")) {
      return `Matched on the snow temperature you measured, ${deg(snow)}, for waxes with a snow range; the others on the air, ${air === null ? "from the forecast" : airText(air)}, against the range printed on the wax.`;
    }
    if (air !== null) {
      return `Matched on the air temperature, ${airText(air)}, against the range printed on each wax. You measured the snow (${deg(snow)}), but none of these waxes has a snow range to compare it with; add one on a wax's page to use it.`;
    }
  }
  if (air !== null) {
    const estimate = snow === null ? "" : ` The snow temperature (${deg(snow)}) is the forecast's estimate, so it isn't used: measure the snow and save it in Today's Skiing Conditions to match on snow.`;
    return `Matched on the air temperature, ${airText(air)}, against the range printed on each wax.${estimate}`;
  }
  if (snow !== null) return `Matched on the estimated snow temperature, ${deg(snow)}: the forecast has no air temperature.`;
  return null;
}

/**
 * When the box has nothing that covers today for this layer: the sentence
 * that leads the shared waxes that would ("Nothing in your box covers −12 °C
 * air; these from the shared list do"). Null when the box fits, or when the
 * shared list has nothing better to offer.
 */
export function shortfallText(l: LayerPlan): string | null {
  if (l.boxFits || l.market.length === 0) return null;
  const covering = l.market.filter((m) => m.inRange === true);
  const t = covering[0]?.t;
  const basis = covering[0]?.basis;
  const what = t === undefined ? "today" : `${deg(t)} ${basis === "air" ? "air" : basis === "snow" ? "snow (as you measured it)" : "snow (estimated)"}`;
  const n = covering.length;
  if (n > 0) {
    if (l.pick) return `Nothing in your box covers ${what}; ${n === 1 ? "this wax from the shared list does" : `these ${n} waxes from the shared list do`}.`;
    return `Nothing suitable in your box. ${n === 1 ? "This wax from the shared list covers" : `These ${n} waxes from the shared list cover`} ${what}.`;
  }
  return l.pick ? null : "Nothing suitable in your box. From the shared list:";
}
