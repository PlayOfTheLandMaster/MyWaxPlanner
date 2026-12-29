import test from "node:test";
import assert from "node:assert/strict";
import { searchVariants } from "@/lib/weather/forecast";
import { CA } from "./place";
import { findElsewhere, findSkiAreas, fromAddress } from "./ski-areas";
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

test("every area is found by its town and province, however the province is written", () => {
  for (const a of SKI_AREAS_CANADA) {
    const dotted = a.province.split("").join(".") + ".";
    for (const q of [`${a.town}, ${a.province}`, `${a.town} ${a.province.toLowerCase()}`, `${a.town}, ${dotted}`, `${a.town}, ${CA[a.province]}, Canada`, `${a.name} ${a.province}`]) {
      // The list shows 12 at most, so a town with many is asked for through the one it must hold.
      const got = findSkiAreas([q], {}, SKI_AREAS_CANADA.filter((x) => x === a || x.town !== a.town));
      assert.ok(got.includes(a), `${q} does not find ${a.name}`);
      assert.ok(got.every((x) => x.province === a.province), `${q} finds another province`);
    }
  }
});

test("Fernie, by the club's name and its web address", () => {
  const both = ["Elk Valley Nordic Centre (Fernie)", "Fernie Golf Course Trails"];
  for (const q of ["Fernie", "Fernie BC", "Fernie Canada", "Fernie Nordic Society", "https://www.fernienordic.com/", "fernienordic.com/trails"])
    assert.deepEqual(names(fromAddress(q)), both, q);
  assert.equal(fromAddress("St. John's"), "St. John's", "not an address");
});

test("the wrong province says where it is instead", () => {
  const texts = searchVariants("Fernie");
  const e = findElsewhere(texts, { country: "ca", province: "Alberta" });
  assert.deepEqual([e?.asked, e?.found, e?.areas.length], ["Alberta", "British Columbia", 2]);
  assert.equal(findElsewhere(["Fernie, Alberta"])?.found, "British Columbia", "typed");
  assert.equal(findElsewhere(texts, { country: "ca", province: "British Columbia" }), null, "found where asked");
  assert.equal(findElsewhere(texts), null, "no province asked for");
  assert.equal(findElsewhere(texts, { country: "us", province: "Montana" }), null, "another country");
  assert.equal(findElsewhere(["Lillehammer"], { province: "Alberta" }), null, "nowhere");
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
