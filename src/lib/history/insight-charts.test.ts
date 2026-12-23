import { test } from "node:test";
import assert from "node:assert/strict";
import {
  bandAverages,
  forecastCheck,
  forecastPlaces,
  kickMisses,
  offFrom,
  ratingLine,
  seasonDays,
  seasons,
  skatePairs,
  skinOrWax,
  smoothCurve,
  topVenues,
  waxRanges,
} from "./insight-charts";
import { kickFinding, placeWords, rangeFinding, seasonFinding } from "./insight-findings";
import type { InsightSession } from "./insights";

const s = (id: string, extra: Partial<InsightSession>): InsightSession => ({
  id,
  technique: "skate",
  snow_temp_c: -5,
  glide_rating: 3,
  grip_rating: null,
  waxes: [],
  ...extra,
});

test("the two places skied most come first", () => {
  const v = ["A", "B", "B", "C", "B", "A"].map((venue_name, i) => s(`s${i}`, { venue_name }));
  assert.deepEqual(topVenues(v), ["B", "A"]);
});

test("a gap of more than 60 days starts a new season", () => {
  const days = seasonDays([
    s("a", { occurred_at: "2025-12-01T17:00:00Z", air_temp_c: -5 }),
    s("e", { occurred_at: "2026-01-20T17:00:00Z", air_temp_c: -9 }),
    s("b", { occurred_at: "2026-03-20T17:00:00Z", air_temp_c: 2 }),
    s("c", { occurred_at: "2026-11-30T17:00:00Z", air_temp_c: -8 }),
    s("d", { occurred_at: "2026-01-10T17:00:00Z", air_temp_c: null }), // no air: left out
  ]);
  assert.deepEqual(
    days.map((d) => d.session),
    ["a", "e", "b", "c"],
  );
  assert.deepEqual(
    seasons(days).map((p) => p.map((d) => d.session)),
    [["a", "e", "b"], ["c"]],
  );
});

test("band averages are keyed by the colder end", () => {
  assert.deepEqual(
    bandAverages([
      { x: -4, y: 3 },
      { x: -5, y: 5 },
      { x: 1, y: 2 },
    ]),
    [
      { from: -6, average: 4, days: 2 },
      { from: 0, average: 2, days: 1 },
    ],
  );
});

test("skate pairs need three fresh days each, and a later day is left out", () => {
  const rows = [
    ...[-10, -8, -6].map((a, i) => s(`c${i}`, { ski_name: "Cold", air_temp_c: a, glide_rating: 4 })),
    ...[0, 2].map((a, i) => s(`w${i}`, { ski_name: "Warm", air_temp_c: a })),
    s("w2", { ski_name: "Warm", air_temp_c: 3, carry_day: 2 }),
  ];
  assert.deepEqual(
    skatePairs(rows).map((p) => p.ski),
    ["Cold"],
  );
});

test("a wax's days outside its printed range are counted", () => {
  const range: [number, number] = [-8, -2];
  const rows = [-5, -1, -12].map((a, i) => s(`s${i}`, { air_temp_c: a, waxes: [{ zone: "glide", name: "Violet", range }] }));
  const [w] = waxRanges(rows, "glide");
  assert.equal(w.outside, 2);
  assert.match(rangeFinding([w], "glide"), /^2 of 3 uses were outside/);
});

test("distance from a range: zero inside, negative colder, positive warmer", () => {
  assert.equal(offFrom(-5, [-8, -2]), 0);
  assert.equal(offFrom(-10, [-8, -2]), -2);
  assert.equal(offFrom(1.5, [-8, -2]), 3.5);
});

test("kick feel is placed against the grip wax's range", () => {
  const grip = (name: string, range: [number, number]) => [{ zone: "grip" as const, name, range }];
  const rows = [
    s("a", { technique: "classic", air_temp_c: -5, kick_feel: "good", waxes: grip("Blue", [-8, -2]) }),
    s("b", { technique: "classic", air_temp_c: 1, kick_feel: "slipping", waxes: grip("Blue", [-8, -2]) }),
    s("c", { technique: "classic", air_temp_c: -12, kick_feel: "icing", waxes: grip("Blue", [-8, -2]) }),
    s("d", { technique: "classic", air_temp_c: -5, kick_feel: "good", waxes: [{ zone: "grip", name: "Typed in" }] }), // no range
  ];
  const m = kickMisses(rows);
  assert.deepEqual(
    m.map((x) => x.offset),
    [0, 3, -4],
  );
  assert.equal(
    kickFinding(m),
    "Of 1 day inside the wax's range, 1 held well; 1 slipped when it was warmer than the wax; 1 iced when it was colder.",
  );
});

test("skin or wax is drawn only when both kinds have three days", () => {
  const rows = [-10, -5, 0].flatMap((a, i) => [
    s(`w${i}`, { technique: "classic", ski_category: "waxable", grip_rating: 4, air_temp_c: a }),
    s(`k${i}`, { technique: "classic", ski_category: "skin", grip_rating: 3, air_temp_c: a }),
  ]);
  assert.equal(skinOrWax(rows)?.length, 3);
  assert.equal(skinOrWax(rows.filter((r) => !r.id.startsWith("k0"))), null);
});

test("the forecast check counts days within 2 degrees", () => {
  const c = forecastCheck([
    s("a", { forecast_air_c: -5, air_temp_c: -4 }),
    s("b", { forecast_air_c: -5, air_temp_c: 0, glide_rating: 1 }),
    s("c", { forecast_air_c: null, air_temp_c: 0 }),
  ]);
  assert.equal(c.points.length, 2);
  assert.equal(c.within2, 1);
  assert.equal(c.farOff, 1);
  assert.equal(c.farOffGlide, 1);
});

test("the season's line names the places", () => {
  const days = [
    { session: "a", date: "2025-12-01", air: -10, venue: "A" },
    { session: "b", date: "2025-12-02", air: 0, venue: "B" },
  ];
  assert.equal(seasonFinding(days, ["A", "B"]), "2 days skied, from −10 °C to 0 °C. On average A was −10 °C and B was 0 °C.");
});

test("a wax's line: averages at each degree, gaps filled in, never beyond the ratings", () => {
  const { points, runs } = ratingLine([
    { air: -10.2, rating: 4 },
    { air: -9.8, rating: 2 },
    { air: -5, rating: 5 },
    { air: -4, rating: 3 },
  ]);
  assert.deepEqual(
    points.map((p) => [p.t, p.days]),
    [
      [-10, 2],
      [-9, 0],
      [-8, 0],
      [-7, 0],
      [-6, 0],
      [-5, 1],
      [-4, 1],
    ],
  );
  assert.equal(points[0].y, 3); // two days at one degree, nothing near
  assert.ok(Math.abs(points[5].y - (5 + 3 / 2) / 1.5) < 1e-9); // the day a degree away counts half
  assert.deepEqual(
    runs.map((r) => r.gap),
    [true, false],
  );
  for (const p of points.slice(0, 6)) assert.ok(p.y >= 3 && p.y <= points[5].y);
});

test("a wax's line: one temperature is a point, and just below zero is 0", () => {
  const { points, runs } = ratingLine([{ air: -0.3, rating: 4 }]);
  assert.deepEqual(points, [{ t: 0, y: 4, days: 1 }]);
  assert.ok(Object.is(points[0].t, 0));
  assert.equal(runs.length, 0);
});

test("waxes come most days first", () => {
  const w = (name: string) => [{ zone: "glide" as const, name }];
  const rows = [s("1", { air_temp_c: -9, waxes: w("Once") }), s("2", { air_temp_c: -3, waxes: w("Twice") }), s("3", { air_temp_c: -2, waxes: w("Twice") })];
  assert.deepEqual(
    waxRanges(rows, "glide").map((x) => x.name),
    ["Twice", "Once"],
  );
});

test("a smooth curve is flat at a peak and never passes the values it joins", () => {
  const ys = [3, 5, 4];
  const [up, down] = smoothCurve([0, 3, 6], ys);
  assert.equal(up.cb, 5);
  assert.equal(down.ca, 5);
  for (const v of [up.ca, down.cb]) assert.ok(v >= 3 && v <= 5);
  assert.deepEqual(smoothCurve([0], [3]), []);
});

test("each place says which way the forecast misses, the furthest off first", () => {
  const at = (venue: string | null, ...offs: number[]) => offs.map((o, i) => ({ session: `${venue}${i}`, forecast: -5, actual: -5 + o, venue }));
  const r = forecastPlaces([
    ...at("Right", 0, 1, -1),
    ...at("Cold", -3, -4, -2),
    ...at("Warm", 2, 2, 1),
    ...at("Both", 4, -4, 4, -4),
    ...at("Once", 9),
    ...at(null, 1),
  ]);
  assert.deepEqual(
    r.places.map((p) => `${p.venue}: ${placeWords(p)}`),
    ["Both: about 4° off, either way", "Cold: about 3° colder than forecast", "Warm: about 2° warmer than forecast", "Right: about right"],
  );
  assert.deepEqual(r.other, { days: 2 });
  assert.deepEqual(forecastPlaces([]), { places: [], other: null });
});
