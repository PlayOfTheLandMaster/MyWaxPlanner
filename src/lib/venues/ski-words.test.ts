import assert from "node:assert/strict";
import { test } from "node:test";
import { COUNTRIES } from "./search-area";
import { kindFromName, kindFromTags, nameWithTown, nearbyKm, nearbyWords } from "./ski-words";

test("every country offered is asked in its own words, English where that is its language", () => {
  const english = COUNTRIES.filter((c) => nearbyWords(c.code) === nearbyWords(undefined)).map((c) => c.name);
  assert.deepEqual(english, ["Canada", "United States", "New Zealand"]);
  for (const c of COUNTRIES) assert.ok(nearbyWords(c.code).length <= 6, c.name);
});

test("names from the map, in each language", () => {
  const nordic: [string, string][] = [
    ["Spikkestad skistadion", "no"], ["Mora skidstadion", "se"], ["Hinton Nordic Centre", "ca"], ["Thaler Loipe", "at"],
    ["Nationales Nordisches Skizentrum Kandersteg", "ch"], ["Nordisches Zentrum Breitenberg/Jägerbild", "de"],
    ["La Darbella - ski nordique", "fr"], ["Foyer de ski de fond du Barioz", "fr"], ["Centro Fondo Campomulo", "it"],
    ["Centro del fondo e del biathlon Fabio Canal", "it"], ["Nordic Arena Toblach - Nordic Arena Dobbiaco", "it"],
    ["Narciarskie Trasy Biegowe", "pl"], ["Běžecký areál Hory - Česká Třebová", "cz"],
  ];
  for (const [name, country] of nordic) assert.equal(kindFromName(name, country), "Nordic centre", name);
  for (const name of ["Vardåsen Skisenter", "Skiareál Plešivec", "Ośrodek Narciarski Trzepowo", "Skigebiet Hochoetz", "Smučarski center Cerkno"])
    assert.equal(kindFromName(name), "Ski area", name);
  assert.equal(kindFromName("Nordic Padel", "no"), null);
  for (const name of ["Kananaskis Nordic Spa", "Nordic Walking Kurse", "Nordic-Walking-Netz", "Biathlon Schießanlage", "Our di Fondo", "Stade des Alpes", "Tekaški klub MARATON Ptuj"])
    assert.equal(kindFromName(name, "ch"), null, name);
});

test("the map's tags or a lift in the name settle downhill; the rest is not guessed", () => {
  assert.equal(kindFromTags("Modum skisenter", { "piste:type": "downhill" }), "Downhill");
  assert.equal(kindFromTags("Porte d'Herbouilly", { sport: "cross_country_skiing" }), "Nordic centre");
  assert.equal(kindFromTags("Both", { "piste:type": "downhill;nordic" }), "Nordic centre");
  for (const n of ["Seefeld / Birkenlift & Geigenbühellift", "Sonnenberglift in Gries", "Serlesbahnen", "Wyciąg narciarski Przy Kolibie"]) assert.equal(kindFromTags(n, {}), "Downhill", n);
  for (const n of ["Seefeld - Rosshütte", "Les Moussières", "Parsenn", "Clifton"]) assert.equal(kindFromTags(n, { sport: "skiing" }), null, n);
});

test("a skills park is no venue, and an Alpine ski club is not a Nordic centre", () => {
  assert.equal(kindFromName("Cross Country Cross Skills Park", "ch"), null);
  assert.equal(kindFromName("Corviglia Ski Club", "ch"), null);
  assert.equal(kindFromName("Lappe Ski Club", "ca"), "Nordic centre");
  assert.equal(kindFromName("Biathlon Arena Lenzerheide", "ch"), "Nordic centre");
});

test("a bare word for a centre gets its town, and the Alps are looked at more closely", () => {
  assert.equal(nameWithTown("Langlaufzentrum", "Davos"), "Langlaufzentrum Davos");
  assert.equal(nameWithTown("Nordisches Zentrum Goms", "Goms"), "Nordisches Zentrum Goms");
  assert.equal(nameWithTown("Langlaufzentrum", undefined), "Langlaufzentrum");
  assert.deepEqual([nearbyKm("ch"), nearbyKm("ca"), nearbyKm(undefined)], [15, 40, 40]);
});
