import assert from "node:assert/strict";
import { test } from "node:test";
import { COUNTRIES } from "./search-area";
import { kindFromName, kindFromTags, nearbyWords } from "./ski-words";

test("every country offered is asked in its own words, English where that is its language", () => {
  const english = COUNTRIES.filter((c) => nearbyWords(c.code) === nearbyWords(undefined)).map((c) => c.name);
  assert.deepEqual(english, ["Canada", "United States", "New Zealand"]);
  for (const c of COUNTRIES) assert.ok(nearbyWords(c.code).length <= 4, c.name);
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
