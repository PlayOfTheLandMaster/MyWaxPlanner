import { test } from "node:test";
import assert from "node:assert/strict";
import type { WaxOption } from "@/lib/history/load";
import { dayLayers, dayLine, expectedFrom, inUse, jobStart, layersFor, prefilled, placeLine, readDayWax, skiStart, stillInBox } from "./day-wax";

const wax = (id: string, group: string, layer_roles: string[], more: Partial<WaxOption> = {}): WaxOption => ({ id, label: id, group, layer_roles, iron_temp_c: null, category: "", form: null, roto_wool: false, tin: null, range: null, ...more });
const BOX = [
  wax("base", "glide", ["base"], { category: "hydrocarbon", form: "solid", iron_temp_c: 130 }),
  wax("blue", "glide", ["base", "temperature"], { category: "hydrocarbon", form: "solid", iron_temp_c: 140 }),
  wax("liquid", "glide", ["temperature", "top_coat"], { form: "liquid" }),
  wax("binder", "grip", ["binder"]),
  wax("violet", "grip", ["kick", "cover"]),
];
const set = (set_at: string, cleared = false) => ({ set_at, cleared, layers: [{ zone: "glide" as const, role: "temperature", wax: "blue" }], place: null });

test("it is today's by the shop's own clock, until it is cleared or the day ends", () => {
  const tz = "America/Edmonton";
  // 8 in the evening in Canmore is already tomorrow in UTC, where the server is.
  assert.equal(inUse(set("2026-12-30T15:00:00Z"), new Date("2026-12-31T03:00:00Z"), tz), true);
  assert.equal(inUse(set("2026-12-30T15:00:00Z"), new Date("2026-12-31T07:30:00Z"), tz), false);
  assert.equal(inUse(set("2026-12-30T15:00:00Z", true), new Date("2026-12-30T16:00:00Z"), tz), false);
  assert.equal(inUse(null, new Date(), tz), false);
});

test("a row that cannot be read is no wax, never an error", () => {
  for (const bad of [null, 3, {}, { set_at: "x", layers: [] }, { set_at: "2026-12-30T15:00:00Z", layers: [{ zone: "sole", wax: "blue" }, null] }]) assert.equal(readDayWax(bad), null);
  assert.deepEqual(readDayWax(set("2026-12-30T15:00:00Z")), set("2026-12-30T15:00:00Z"));
});

test("a wax taken out of the box is left out", () => {
  assert.equal(stillInBox(set("2026-12-30T15:00:00Z"), BOX).length, 1);
  assert.equal(stillInBox(set("2026-12-30T15:00:00Z"), []).length, 0);
});

test("each wax gets the role it is made for, the day's wax first", () => {
  assert.deepEqual(dayLayers(["base", "blue"], ["binder", "violet"], BOX).map((l) => l.role), ["base", "temperature", "binder", "kick"]);
  assert.deepEqual(dayLayers(["blue", "liquid"], [], BOX).map((l) => l.role), ["temperature", "top_coat"]);
  // Only the zone's own waxes, and only ones in the box.
  assert.deepEqual(dayLayers(["violet", "gone"], ["blue"], BOX), []);
});

test("a wax job begins with how each wax goes on", () => {
  const [a, b] = prefilled(dayLayers(["blue", "liquid"], [], BOX), BOX);
  assert.deepEqual([a.method, a.iron_temp_c, a.day], ["iron", "140", true]);
  assert.deepEqual([b.method, b.iron_temp_c], ["liquid", ""]);
});

test("a wax job starts with the waxes and the temperature they were chosen for", () => {
  const place = { venue: "Canmore Nordic Centre", venue_id: "v", when: "today" as const, air: -6, snow: { day: "2026-12-30", venue_id: "v", snow_temp_c: -7, snow_humidity_band: "dry" as const, snow_type: "fine_grained" as const, track: null, measured: false, checked_at: "2026-12-30T15:00:00Z" }, read_at: null, corrected: false };
  const day = { ...set("2026-12-30T15:00:00Z"), place };
  const s = jobStart(day, BOX);
  assert.deepEqual([s.layers.length, s.expected, s.expectedFor?.startsWith("Canmore Nordic Centre today")], [1, -6, true]);
  // No forecast, or none of its waxes left: no temperature either.
  assert.deepEqual(jobStart({ ...day, place: { ...place, air: null, snow: null } }, BOX), { layers: s.layers, expected: null });
  assert.deepEqual(jobStart(day, []), { layers: [], expected: null });
});

test("grip wax only on skis that take it", () => {
  const day = prefilled(dayLayers(["blue"], ["violet"], BOX), BOX);
  const zones = (t: string, c: string | null) => layersFor(day, t, c).map((l) => l.zone);
  assert.deepEqual(zones("skate", null), ["glide"]);
  assert.deepEqual(zones("", null), ["glide"]);
  assert.deepEqual(zones("classic", "waxable"), ["glide", "grip"]);
  assert.deepEqual(zones("classic", null), ["glide", "grip"]);
  assert.deepEqual(zones("classic", "skin"), ["glide"]);
  // One put on by hand stays, on skins too.
  assert.equal(layersFor([{ zone: "grip" as const }], "classic", "skin").length, 1);
});

test("where it was chosen for is read back, and the place is kept with no forecast", () => {
  const snow = { day: "2026-12-30", venue_id: "v", snow_temp_c: -9, snow_humidity_band: "dry", snow_type: "fine_grained", track: null, measured: false, checked_at: "" };
  const place = { venue: "Canmore", venue_id: "v", when: "tomorrow", air: -8, snow, read_at: "2026-12-30T15:00:00.000Z", corrected: false };
  const read = readDayWax({ ...set("2026-12-30T15:00:00Z"), place })?.place;
  assert.deepEqual(read, place);
  assert.match(placeLine(read!), /^Canmore tomorrow: −8 °C, /);
  assert.match(dayLine(read!), /^tomorrow: −8 °C, /);
  assert.equal(expectedFrom(read!), -8);
  assert.equal(expectedFrom({ ...read!, air: 19 }), null);
  assert.equal(expectedFrom(null), null);
  const first = { venue: "Canmore", when: "tomorrow", air: -8, snow };
  assert.deepEqual(readDayWax({ ...set("2026-12-30T15:00:00Z"), place: first })?.place, { ...place, read_at: null }, "the first ones had the id with the snow only");
  for (const bare of [{ ...place, air: null, snow: null }, { ...place, air: "x" }, { ...place, snow: {} }]) {
    const p = readDayWax({ ...set("2026-12-30T15:00:00Z"), place: bare })!.place!;
    assert.deepEqual(p, { ...place, air: null, snow: null, read_at: null });
    assert.equal(dayLine(p), "tomorrow");
    assert.equal(expectedFrom(p), null);
  }
  assert.equal(readDayWax({ ...set("2026-12-30T15:00:00Z"), place: { ...place, snow: { ...snow, measured: true } } })?.place?.corrected, true, "snow typed in is left by a refresh");
  for (const bad of [{ venue: "Canmore" }, 3]) assert.equal(readDayWax({ ...set("2026-12-30T15:00:00Z"), place: bad })?.place, null);
});

test("the forecast is for when they ski, not for when the shop opens", () => {
  assert.deepEqual(skiStart({ date: "2026-12-31", time: "08:00" }, "today"), { date: "2026-12-31", time: "10:00" });
  assert.deepEqual(skiStart({ date: "2026-12-31", time: "13:00" }, "today"), { date: "2026-12-31", time: "13:00" });
  assert.deepEqual(skiStart({ date: "2026-12-31", time: "16:00" }, "tomorrow"), { date: "2027-01-01", time: "10:00" });
});
