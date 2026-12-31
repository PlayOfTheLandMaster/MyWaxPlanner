import { test } from "node:test";
import assert from "node:assert/strict";
import { compareSections, parseCompareIds } from "./compare";
import type { Session } from "./load";

const id = (n: number) => `00000000-0000-0000-0000-00000000000${n}`;

function session(over: Partial<Session>): Session {
  return {
    id: id(1),
    occurred_at: "2026-11-15T18:00:00Z",
    status: "completed",
    technique: "classic",
    mode: "recreational",
    ski_id: null,
    venue_id: null,
    event_name: null,
    event_distance_km: null,
    event_result: null,
    finish_notes: null,
    finish_tags: [],
    glide_rating: 4,
    grip_rating: 3,
    durability_rating: null,
    durability_km: null,
    durability_hours: null,
    pace_s_per_km: null,
    kick_feel: null,
    notes: null,
    ski: { name: "Fischer" },
    skier: null,
    venue: { name: "Canmore" },
    actual: {
      air_temp_c: -3, snow_temp_c: -5, snow_temp_estimated: false, air_rh_pct: null, air_humidity_band: "dry",
      snow_humidity_band: "dry", snow_type: "fine_grained", new_snow_cm: null, sky: null, wind_kmh: null, track: null,
    },
    forecast: null,
    layers: [],
    photos: [],
    plan: null,
    wax_steps_done: [],
    waxed_at: null,
    ...over,
  } as Session;
}

const layer = (zone: "glide" | "grip", position: number, layer_role: string, name: string) => ({
  id: `${zone}${position}`, zone, position, layer_role, product_id: null, user_product_id: null, custom_product: null,
  method: null, iron_temp_c: null, passes: null, scrape_brush_steps: null, notes: null,
  product: { name, fluoro_status: "fluoro_free", published_temp_min_c: null, published_temp_max_c: null, temp_min_c: null, temp_max_c: null, brand: { name: "Swix" } },
});

const sections = (list: Session[]) => compareSections(list);
const find = (list: Session[], label: string) => sections(list).flatMap((s) => s.rows).find((r) => r.label === label);

test("ids: uuids only, no repeats, at most four", () => {
  assert.deepEqual(parseCompareIds([id(1), id(1), "nope", `${id(2)},${id(3)}`]), { ids: [id(1), id(2), id(3)], tooMany: false });
  const five = parseCompareIds([1, 2, 3, 4, 5].map(id));
  assert.equal(five.ids.length, 4);
  assert.equal(five.tooMany, true);
  assert.deepEqual(parseCompareIds(undefined), { ids: [], tooMany: false });
});

test("rows that differ are marked; rows that agree are not", () => {
  const a = session({ glide_rating: 4 });
  const b = session({ id: id(2), glide_rating: 2, actual: { ...a.actual!, snow_temp_c: -12 } });
  assert.equal(find([a, b], "Skis")?.differs, false);
  assert.equal(find([a, b], "Glide")?.differs, true);
  assert.deepEqual(find([a, b], "Snow")?.values, ["−5 °C", "−12 °C"]);
});

test("layers line up by role, in prep order", () => {
  const a = session({ layers: [layer("glide", 2, "top_coat", "Top"), layer("glide", 1, "base", "V20 Green")] });
  const b = session({ id: id(2), layers: [layer("glide", 1, "base", "V30 Blue")] });
  const glide = sections([a, b]).find((s) => s.title === "Wax")!;
  assert.deepEqual(glide.rows.map((r) => r.label), ["Base layer", "Top coat"]);
  assert.deepEqual(glide.rows[0].values, ["Swix V20 Green", "Swix V30 Blue"]);
  assert.deepEqual(glide.rows[1].values, ["Swix Top", null]);
  assert.equal(glide.rows[1].differs, true);
});

test("empty rows and sections are dropped; skate-only hides grip", () => {
  const a = session({ technique: "skate", grip_rating: null });
  const b = session({ id: id(2), technique: "skate", grip_rating: null });
  const titles = sections([a, b]).map((s) => s.title);
  assert.ok(!titles.includes("Wax")); // no layers at all
  assert.equal(find([a, b], "Grip wax"), undefined);
  assert.equal(find([a, b], "Grip"), undefined);
  assert.equal(find([a, b], "Event"), undefined);
});

test("forecast-only conditions say so; notes are not compared", () => {
  const a = session({ actual: null, forecast: session({}).actual, notes: "fast" });
  const b = session({ id: id(2), notes: "slow" });
  assert.equal(find([a, b], "Snow")?.values[0], "−5 °C (forecast)");
  assert.equal(find([a, b], "Notes"), undefined);
});

test("How it went is the first section (the owner's call)", () => {
  const a = session({ glide_rating: 4 });
  const b = session({ id: id(2), glide_rating: 2 });
  assert.equal(sections([a, b])[0]?.title, "How it went");
});

test("Ski info has a Strava row of links, never shaded, and only Strava's", () => {
  const a = session({ strava_url: "https://strava.app.link/SodtYdUON8b" });
  const b = session({ id: id(2), strava_url: null });
  const c = session({ id: id(3), strava_url: "https://evil.example/x" });
  const where = sections([a, b, c]).find((s) => s.title === "Ski info")!;
  const strava = where.rows.find((r) => r.label === "Strava")!;
  assert.deepEqual(strava.values, ["https://strava.app.link/SodtYdUON8b", null, null]);
  assert.equal(strava.kind, "link");
  assert.equal(strava.differs, false);
  // No links at all: no row.
  assert.equal(find([b], "Strava"), undefined);
});

test("Wax follows How it went: glide layers, then one Grip wax row (classic)", () => {
  const a = session({
    technique: "classic",
    layers: [layer("glide", 1, "base", "V20 Green"), layer("grip", 2, "kick", "VR45"), layer("grip", 1, "binder", "KB20")],
  });
  const b = session({ id: id(2), technique: "classic", layers: [layer("glide", 1, "base", "V30 Blue")] });
  const all = sections([a, b]);
  assert.deepEqual(all.slice(0, 2).map((s) => s.title), ["How it went", "Wax"]);
  const wax = all[1];
  assert.deepEqual(wax.rows.map((r) => r.label), ["Base layer", "Grip wax"]);
  assert.deepEqual(wax.rows[1].values, ["Swix KB20 + Swix VR45", null]);
  assert.ok(!all.some((s) => s.title === "Grip wax" || s.title === "Glide wax"));
});

test("Pace always shows in How it went, dashes when no session has one", () => {
  const a = session({});
  const b = session({ id: id(2) });
  const pace = find([a, b], "Pace");
  assert.deepEqual(pace?.values, [null, null]);
  assert.equal(pace?.differs, false);
  assert.ok(sections([a, b])[0].rows.some((r) => r.label === "Pace"));
  assert.deepEqual(find([a, session({ id: id(3), pace_s_per_km: 275 })], "Pace")?.values, [null, "4:35 /km · 13.1 km/h"]);
});

test("Ski info is last, with no Date or Venue rows", () => {
  const a = session({ glide_rating: 4 });
  const b = session({ id: id(2), glide_rating: 2 });
  const all = sections([a, b]);
  assert.equal(all.at(-1)?.title, "Ski info");
  assert.ok(!all.some((s) => s.title === "When and where"));
  assert.equal(find([a, b], "Date"), undefined);
  assert.equal(find([a, b], "Venue"), undefined);
});

test("a shop's Customer ID sits under the name in Ski info, dashes and all; nobody else has the row", () => {
  const two = [session({}), session({ id: id(2) })];
  const info = (ids?: (string | null)[]) => compareSections(two, "Shop", ids).find((s) => s.title === "Ski info")!.rows;
  assert.deepEqual(info(["C-1042", "C-1043"]).slice(0, 2).map((r) => r.label), ["Skier", "Customer ID"]);
  assert.equal(info(["C-1042", "C-1043"])[1].differs, true);
  assert.deepEqual(info([null, null])[1].values, [null, null]);
  assert.ok(!info().some((r) => r.label === "Customer ID"));
});

test("a shop's Grip row says NA on skate skis, and a dash on classic where nobody has rated it", () => {
  const glide = layer("glide", 1, "temperature", "Blue");
  const grip = layer("grip", 1, "kick", "Violet");
  const jobs = [
    session({ technique: "skate", grip_rating: null, layers: [glide] }),
    session({ id: id(2), technique: "classic", grip_rating: null, layers: [glide] }),
    session({ id: id(3), grip_rating: 4, layers: [glide, grip] }),
  ];
  const row = (ids?: null[]) => compareSections(jobs, "Shop", ids).flatMap((s) => s.rows).find((r) => r.label === "Grip")?.values;
  assert.deepEqual(row([null, null, null]), ["NA", null, "4/5"]);
  // An account that is not a shop keeps its dashes.
  assert.deepEqual(row(), [null, null, "4/5"]);
});
