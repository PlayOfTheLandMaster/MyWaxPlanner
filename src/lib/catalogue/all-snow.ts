// "All snow types" is all eight ticked, not an empty list (the owner's call,
// 8 December 2026). An empty list means nobody has said; all eight means a
// maker said the wax suits any snow. The suggestions treat both the same
// (no lift, no penalty): a wax made for every snow is not made for today's in
// particular, and lifting it every day would tie it with a specialist.
import { HUMIDITY_BANDS, SNOW_TYPES } from "@/lib/catalogue/vocab";

/** True when every value of the vocabulary is in the list. */
export const coversAll = (list: readonly string[], all: readonly string[]) => all.every((v) => list.includes(v));

export const allSnow = (list: readonly string[]) => coversAll(list, SNOW_TYPES);
export const allHumidity = (list: readonly string[]) => coversAll(list, HUMIDITY_BANDS);

/** A list the suggestions read as saying something: not empty and not everything. */
export const narrows = (list: readonly string[], all: readonly string[]) => list.length > 0 && !coversAll(list, all);

export const ALL_SNOW_LABEL = "All snow types";
