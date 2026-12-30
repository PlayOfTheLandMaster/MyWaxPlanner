import { test } from "node:test";
import assert from "node:assert/strict";
import type { WaxOption } from "@/lib/history/load";
import { dayLayers, inUse, layersFor, prefilled, readDayWax, stillInBox } from "./day-wax";

const wax = (id: string, group: string, layer_roles: string[], more: Partial<WaxOption> = {}): WaxOption => ({ id, label: id, group, layer_roles, iron_temp_c: null, category: "", form: null, roto_wool: false, tin: null, range: null, ...more });
const BOX = [
  wax("base", "glide", ["base"], { category: "hydrocarbon", form: "solid", iron_temp_c: 130 }),
  wax("blue", "glide", ["base", "temperature"], { category: "hydrocarbon", form: "solid", iron_temp_c: 140 }),
  wax("liquid", "glide", ["temperature", "top_coat"], { form: "liquid" }),
  wax("binder", "grip", ["binder"]),
  wax("violet", "grip", ["kick", "cover"]),
];
const set = (set_at: string, cleared = false) => ({ set_at, cleared, layers: [{ zone: "glide" as const, role: "temperature", wax: "blue" }] });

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
