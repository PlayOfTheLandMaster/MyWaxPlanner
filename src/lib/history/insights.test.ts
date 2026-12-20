import { test } from "node:test";
import assert from "node:assert/strict";
import { bandOf, bestByBand, rated, withRating, spreads, tempDomain, usage, type InsightSession } from "./insights";

const s = (id: string, temp: number | null, glide: number | null, glideWaxes: string[], extra: Partial<InsightSession> = {}): InsightSession => ({
  id,
  technique: "skate",
  snow_temp_c: temp,
  glide_rating: glide,
  grip_rating: null,
  waxes: glideWaxes.map((name) => ({ zone: "glide", name })),
  ...extra,
});

const history = [
  s("a", -5, 4, ["Swix V20 Green"]),
  s("b", -6, 5, ["Swix V20 Green", "Vauhti UP Polar"]),
  s("c", -2, 2, ["Swix V20 Green"]),
  s("d", -1, 4, ["Rex Blue"]),
  s("e", null, 5, ["Rex Blue"]), // no snow temperature: not charted
  s("f", -1, null, ["Rex Blue"]), // not rated: counts only for usage
];

test("only rated sessions with a snow temperature are charted", () => {
  assert.deepEqual(rated(history, "glide").map((x) => x.id), ["a", "b", "c", "d"]);
});

test("each wax's spread, most-rated first, points coldest first", () => {
  const w = spreads(history, "glide");
  assert.deepEqual(w.map((x) => x.name), ["Swix V20 Green", "Vauhti UP Polar", "Rex Blue"]); // one rating each: the better one first
  assert.deepEqual(w[0].points.map((p) => p.temp), [-6, -5, -2]);
  assert.equal(w[0].average, 3.7);
});

test("bands: bounds are min-inclusive", () => {
  assert.equal(bandOf(-15).key, "c15");
  assert.equal(bandOf(-3).key, "c3");
  assert.equal(bandOf(0).key, "zero");
  assert.equal(bandOf(-30).key, "cold");
});

test("best wax per band, ties to the more-rated wax", () => {
  const best = bestByBand(history, "glide");
  const c8 = best.find((b) => b.band.key === "c8")!;
  assert.equal(c8.name, "Vauhti UP Polar"); // 5.0 from one session beats V20's 4.5
  const c3 = best.find((b) => b.band.key === "c3")!;
  assert.equal(c3.name, "Rex Blue");
  assert.equal(best.find((b) => b.band.key === "cold")!.name, null);
});

test("a band's waxes with a day at one rating, most such days first", () => {
  const more = [...history, s("g", -7, 5, ["Swix V20 Green"])];
  const c8 = bestByBand(more, "glide").find((b) => b.band.key === "c8")!;
  assert.deepEqual(withRating(c8, 5).map((w) => [w.name, w.counts[5]]), [["Swix V20 Green", 2], ["Vauhti UP Polar", 1]]);
  assert.deepEqual(withRating(c8, 4).map((w) => w.name), ["Swix V20 Green"]);
  assert.deepEqual(withRating(c8, 1), []);
});

test("grip ratings only count for classic", () => {
  const grip = [
    { ...s("g", -5, null, []), technique: "classic" as const, grip_rating: 4, waxes: [{ zone: "grip" as const, name: "Rex Blue" }] },
    { ...s("h", -5, null, []), technique: "skate" as const, grip_rating: 4, waxes: [{ zone: "grip" as const, name: "Rex Blue" }] },
  ];
  assert.deepEqual(rated(grip, "grip").map((x) => x.id), ["g"]);
});

test("usage counts every session, rated or not", () => {
  assert.deepEqual(usage(history, "glide"), [
    { name: "Swix V20 Green", sessions: 3 },
    { name: "Rex Blue", sessions: 3 },
    { name: "Vauhti UP Polar", sessions: 1 },
  ].sort((a, b) => b.sessions - a.sessions || a.name.localeCompare(b.name)));
});

test("the temperature axis is padded and spans at least ten degrees", () => {
  const [lo, hi] = tempDomain(spreads(history, "glide"));
  assert.ok(lo <= -8 && hi >= 1);
  assert.ok(hi - lo >= 10);
  assert.deepEqual(tempDomain([]), [-20, 5]);
});

test("later days on a wax job stay out of the fresh charts and show in how a wax held up", async () => {
  const { holdUp: hold, rated: fresh, usage: used } = await import("./insights");
  const wax = [{ zone: "glide" as const, name: "LF8" }];
  const list = [
    { id: "a", technique: "skate" as const, snow_temp_c: -5, glide_rating: 5, grip_rating: null, waxes: wax },
    { id: "b", technique: "skate" as const, snow_temp_c: -8, glide_rating: 4, grip_rating: null, waxes: wax, carried_from: "a", carry_day: 2 },
    { id: "c", technique: "skate" as const, snow_temp_c: -2, glide_rating: 2, grip_rating: null, waxes: wax, carried_from: "a", carry_day: 3 },
  ];
  assert.deepEqual(fresh(list, "glide").map((s) => s.id), ["a"]);
  assert.deepEqual(used(list, "glide"), [{ name: "LF8", sessions: 1 }]);
  assert.deepEqual(hold(list, "glide"), [
    { name: "LF8", days: [{ day: 1, average: 5, sessions: 1 }, { day: 2, average: 4, sessions: 1 }, { day: 3, average: 2, sessions: 1 }] },
  ]);
});

test("how long each wax lasted: best first, later days and unrated left out", async () => {
  const { lasted } = await import("./insights");
  const rows = [
    s("a", -5, 4, ["Green", "Blue"], { durability_rating: 4 }),
    s("b", -5, 4, ["Green"], { durability_rating: 2 }),
    s("c", -5, 4, ["Blue"], { durability_rating: 5 }),
    s("d", -5, 4, ["Blue"], { durability_rating: 1, carry_day: 2, carried_from: "c" }),
    s("e", -5, 4, ["Red"]),
  ];
  assert.deepEqual(lasted(rows, "glide"), [
    { name: "Blue", average: 4.5, sessions: 2, counts: [0, 0, 0, 0, 1, 1] },
    { name: "Green", average: 3, sessions: 2, counts: [0, 0, 1, 0, 1, 0] },
  ]);
  const { lastedAt } = await import("./insights");
  assert.deepEqual(lastedAt(lasted(rows, "glide"), 4).map((l) => l.name), ["Blue", "Green"]);
  assert.deepEqual(lastedAt(lasted(rows, "glide"), 2).map((l) => l.name), ["Green"]);
  assert.deepEqual(lastedAt(lasted(rows, "glide"), 3), []);
});

test("pace on each wax: fastest average first, later days and no-pace days left out", async () => {
  const { paceOnWax } = await import("./insights");
  const rows = [
    s("a", -5, 4, ["Green", "Blue"], { pace_s_per_km: 300 }),
    s("b", -5, 4, ["Green"], { pace_s_per_km: 330 }),
    s("c", -5, 4, ["Blue"], { pace_s_per_km: 270 }),
    s("d", -5, 4, ["Blue"], { pace_s_per_km: 400, carry_day: 2, carried_from: "c" }),
    s("e", -5, 4, ["Red"]),
  ];
  assert.deepEqual(paceOnWax(rows, "glide"), [
    { name: "Blue", average: 285, fastest: 270, sessions: 2 },
    { name: "Green", average: 315, fastest: 300, sessions: 2 },
  ]);
  const rated = [s("f", -5, 5, ["Blue"], { pace_s_per_km: 250 }), s("g", -5, 3, ["Green"], { pace_s_per_km: 260 }), ...rows];
  assert.deepEqual(paceOnWax(rated, "glide", 8, 5), [{ name: "Blue", average: 250, fastest: 250, sessions: 1 }]);
  assert.deepEqual(paceOnWax(rated, "glide", 8, 1), []);
});

test("how the kick felt with each grip wax: counts, classic only", async () => {
  const { kickFelt } = await import("./insights");
  const grip = (id: string, kick: "slipping" | "good" | "icing" | null, names: string[]): InsightSession => ({
    ...s(id, -3, null, []),
    technique: "classic",
    kick_feel: kick,
    waxes: names.map((name) => ({ zone: "grip" as const, name })),
  });
  const rows = [grip("a", "slipping", ["VR40"]), grip("b", "good", ["VR40"]), grip("c", "icing", ["VR50"]), grip("d", null, ["VR50"])];
  assert.deepEqual(kickFelt(rows), [
    { name: "VR40", good: 1, slipping: 1, icing: 0 },
    { name: "VR50", good: 0, slipping: 0, icing: 1 },
  ]);
});
