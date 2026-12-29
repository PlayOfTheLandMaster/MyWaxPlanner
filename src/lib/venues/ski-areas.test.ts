import test from "node:test";
import assert from "node:assert/strict";
import { searchVariants } from "@/lib/weather/forecast";
import { CA } from "./place";
import { findSkiAreas } from "./ski-areas";
import { SKI_AREAS_CANADA } from "./ski-areas-canada";

const names = (q: string, area = {}) => findSkiAreas(searchVariants(q), area).map((a) => a.name);

test("the areas the owner could not find are found, by the names people use", () => {
  assert.equal(names("Gatineau Park")[0], "Gatineau Park");
  assert.equal(names("Hardwood Hills")[0], "Hardwood Ski and Bike");
  assert.equal(names("Arrowhead")[0], "Arrowhead Provincial Park");
  assert.ok(names("Rossland").includes("Black Jack Ski Club"), "by its town");
});

test("spelling a skier would not think about", () => {
  assert.equal(names("mont royal")[0], "Mont-Royal", "no hyphen");
  assert.equal(names("foret montmorency")[0], "Forêt Montmorency", "no accents");
  assert.equal(names("Silverstar")[0], "Silver Star Nordic", "joined up");
  assert.equal(names("sover")[0], "Sovereign Lake Nordic Centre", "half typed");
  assert.equal(names("Lappe Ski Club")[0], "Lappe Nordic Centre", "another word for the kind of place");
});

test("a province narrows it, typed or picked", () => {
  assert.deepEqual(names("Kinsmen Park, Alberta"), ["Kinsmen Park"]);
  assert.equal(findSkiAreas(["Kinsmen Park, Alberta"])[0].province, "AB");
  assert.equal(findSkiAreas(["Kinsmen Park"], { country: "ca", province: "Saskatchewan" })[0].province, "SK");
  assert.deepEqual(names("Gatineau Park", { country: "us" }), []);
});

test("words that name no place, or nothing listed, find nothing", () => {
  assert.deepEqual(names("ski club"), []);
  assert.deepEqual(names("Lillehammer"), []);
});

test("every row is a position in Canada, once", () => {
  const seen = new Set<string>();
  for (const a of SKI_AREAS_CANADA) {
    assert.ok(CA[a.province], `${a.name}: ${a.province}`);
    // A box, not the border: Upper Canada's trails are on the St. Lawrence, across from New York.
    assert.ok(a.latitude > 43 && a.latitude < 70 && a.longitude > -138 && a.longitude < -52, `${a.name} is outside Canada`);
    const key = `${a.name}|${a.province}`;
    assert.ok(!seen.has(key), `${key} is listed twice`);
    seen.add(key);
  }
});
