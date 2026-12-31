// Today's temperature band (the owner's design pick, step 1 of the redesign):
// wax tins are coloured by the temperature they are for, coldest to warmest
// green, blue, violet, yellow and red (the owner's order). Skiers read those colours already, so
// the band under Today's temperature uses them. The bounds are the usual
// spread across makers, not any one maker's: the band is a hint at a glance,
// and the suggestions never read it.

export const TINS = ["green", "blue", "violet", "yellow", "red"] as const;
export type Tin = (typeof TINS)[number];

/** Each tin's span in °C; the two ends are open, drawn as −20 and +10. */
const SPANS: Record<Tin, [number, number]> = {
  green: [-20, -10],
  blue: [-10, -3],
  violet: [-3, 0],
  yellow: [0, 3],
  red: [3, 10],
};

/** The marks under the band, at the joins between tins. */
export const TIN_JOINS = [-10, -3, 0, 3];

/**
 * Which tin a temperature falls in, and where to put the marker (0–100 % across
 * the band). Each tin gets an equal fifth of the band, so the narrow ranges
 * near zero, where the choice matters most, are as wide as the cold ones.
 * A join belongs to the warmer tin: 0 °C is yellow, as a tin printed "0 to +3" says.
 */
export function tinFor(c: number): { tin: Tin; at: number } {
  const t = Number.isFinite(c) ? c : 0;
  const i = TINS.findIndex((k) => t < SPANS[k][1]);
  const index = i === -1 ? TINS.length - 1 : i;
  const [lo, hi] = SPANS[TINS[index]];
  const within = Math.min(Math.max((t - lo) / (hi - lo), 0), 1);
  return { tin: TINS[index], at: Math.round((index + within) * 20 * 10) / 10 };
}

/** A wax's colour: a tin's, or "all" for one made for most of the winter. */
export type WaxTin = Tin | "all";

/**
 * Too wide for one colour (the owner's question, 31 December 2026): −22 to +2 °C has its middle in blue, which says
 * nothing. 15 degrees or more, from −5 °C or colder to freezing or warmer; −30 to −10 °C is wide too, but only cold.
 */
const allRound = (lo: number, hi: number) => hi - lo >= 15 && lo <= -5 && hi >= 0;

/**
 * The tin a wax's own range belongs to, by its middle: the colour drawn beside
 * a layer on the session page. The printed range first (most makers print the
 * air), else the snow range; a wax with neither, or with only one end, has no tin.
 */
export function tinForRange(r: {
  published_temp_min_c: number | null;
  published_temp_max_c: number | null;
  temp_min_c: number | null;
  temp_max_c: number | null;
}): WaxTin | null {
  const pair: [number | null, number | null][] = [
    [r.published_temp_min_c, r.published_temp_max_c],
    [r.temp_min_c, r.temp_max_c],
  ];
  for (const [lo, hi] of pair) {
    if (lo !== null && hi !== null) return allRound(lo, hi) ? "all" : tinFor((lo + hi) / 2).tin;
  }
  return null;
}
