import assert from "node:assert/strict";
import { test } from "node:test";
import { areaFor, placeChoices, dayChoices, placeLabel, ratedLine, readRating } from "./rating";
import { SKI_AREAS_CANADA } from "@/lib/venues/ski-areas-canada";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

test("only the glide is needed, and the grip when there is grip wax", () => {
  assert.deepEqual(readRating(form({ glide: "4" }), false, "2026-12-29", "2027-01-02"), { glide: 4, grip: null, comment: null, skiedOn: null, place: null, air: null, snow: null });
  assert.match((readRating(form({ glide: "4" }), true, null, "2027-01-02") as { error: string }).error, /Grip/);
  assert.match((readRating(form({}), false, null, "2027-01-02") as { error: string }).error, /Glide/);
});

test("the day is from the waxing to today", () => {
  const on = (skied_on: string) => readRating(form({ glide: "4", skied_on }), false, "2026-12-29", "2027-01-02");
  assert.ok(!("error" in on("2026-12-29")) && !("error" in on("2027-01-02")));
  assert.match((on("2026-12-28") as { error: string }).error, /before the skis were waxed/);
  assert.match((on("2027-01-03") as { error: string }).error, /not come yet/);
  assert.match((on("soon") as { error: string }).error, /could not be read/);
});

test("every place offered is found again, and a vague one is not guessed at", () => {
  for (const a of SKI_AREAS_CANADA) assert.equal(areaFor(placeLabel(a))?.name, a.name);
  assert.equal(areaFor("Canmore Nordic Centre")?.town, "Canmore");
  assert.equal(areaFor("Fernie")?.town, "Fernie", "two places there, one weather");
  assert.equal(areaFor("Nordic Centre"), null, "many towns");
  assert.equal(areaFor("my back yard"), null);
});

test("the shop reads what was given and nothing that was not", () => {
  const r = { glide: 4, grip: null, comment: null, skied_on: null, place: null, air_temp_c: null, snow_temp_c: null, created_at: "" };
  assert.equal(ratedLine(r), "Rated by the customer.");
  assert.equal(
    ratedLine({ ...r, skied_on: "2027-01-02", place: "Canmore Nordic Centre, AB", air_temp_c: "-6.0", snow_temp_c: "-8.0" }),
    "Rated by the customer. Skied Saturday 2 January 2027 at Canmore Nordic Centre, AB. −6 °C air at noon, snow about −8 °C.",
  );
});

test("a temperature may be typed with no day or place, and says it is the customer's own", () => {
  const read = (o: Record<string, string>) => readRating(form({ glide: "4", ...o }), false, null, "2027-01-02");
  const got = (o: Record<string, string>) => read(o) as { air: number | null; snow: number | null };
  for (const typed of ["-7", "−7", " -7.0 ", "-7,0"]) assert.equal(got({ air: typed }).air, -7);
  assert.equal(got({ air: "0" }).air, 0);
  assert.equal(got({ air: "" }).air, null);
  for (const typed of ["cold", "-70", "45", "7-"]) assert.match((read({ air: typed }) as { error: string }).error, /temperature/);
  assert.deepEqual([got({ air: "-6", snow: "-8" }).snow, got({ snow: "-8" }).snow, got({ air: "-6", snow: "3" }).snow], [-8, null, null]);
  const r = { glide: 4, grip: null, comment: null, skied_on: null, place: null, air_temp_c: "-7.0", snow_temp_c: null, created_at: "" };
  assert.equal(ratedLine(r), "Rated by the customer. About −7 °C, the customer's own figure.");
});

test("no day is offered from before the waxing", () => {
  assert.deepEqual(dayChoices("2027-01-02", "2027-01-02"), { today: true, yesterday: null, earlier: false });
  assert.deepEqual(dayChoices("2027-01-01", "2027-01-02"), { today: true, yesterday: "2027-01-01", earlier: false });
  assert.deepEqual(dayChoices("2026-12-30", "2027-01-01"), { today: true, yesterday: "2026-12-31", earlier: true });
  assert.deepEqual(dayChoices(null, "2027-01-02"), { today: true, yesterday: "2027-01-01", earlier: true });
});

test("a province typed by itself offers its places, and one picked offers nothing more", () => {
  for (const typed of ["Yukon", "yuk", "YT"]) assert.ok(placeChoices(typed).includes("Whitehorse Nordic Centre, YT") && placeChoices(typed).every((p) => p.endsWith(", YT")), typed);
  assert.ok(placeChoices("Québec").length > 30);
  assert.equal(areaFor("Quebec"), null, "which one is theirs to say");
  assert.ok(placeChoices("fern").includes("Elk Valley Nordic Centre (Fernie), BC"));
  assert.deepEqual(placeChoices("Whitehorse Nordic Centre, YT"), []);
  assert.deepEqual(placeChoices("Y"), []);
});
