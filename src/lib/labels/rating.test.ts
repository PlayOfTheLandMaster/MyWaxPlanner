import assert from "node:assert/strict";
import { test } from "node:test";
import { areaFor, placeLabel, ratedLine, readRating } from "./rating";
import { SKI_AREAS_CANADA } from "@/lib/venues/ski-areas-canada";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

test("only the glide is needed, and the grip when there is grip wax", () => {
  assert.deepEqual(readRating(form({ glide: "4" }), false, "2026-12-29", "2027-01-02"), { glide: 4, grip: null, comment: null, skiedOn: null, place: null });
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
  assert.equal(areaFor("Fernie"), null, "two places there");
  assert.equal(areaFor("my back yard"), null);
});

test("the shop reads what was given and nothing that was not", () => {
  const r = { glide: 4, grip: null, comment: null, skied_on: null, place: null, air_temp_c: null, snow_temp_c: null, created_at: "" };
  assert.equal(ratedLine(r), "Rated by the customer.");
  assert.equal(
    ratedLine({ ...r, skied_on: "2027-01-02", place: "Canmore Nordic Centre, AB", air_temp_c: "-6.0" }),
    "Rated by the customer. Skied Saturday 2 January 2027 at Canmore Nordic Centre, AB. −6 °C air at noon.",
  );
});
