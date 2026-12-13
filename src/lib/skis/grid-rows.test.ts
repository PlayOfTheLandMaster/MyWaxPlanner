import { test } from "node:test";
import assert from "node:assert/strict";
import { parseTable } from "@/lib/skiers/rows";
import { readSki } from "./input";
import {
  blankSkiRow,
  defaultSkiName,
  matchSkier,
  placeSkiTable,
  readBrand,
  readCategory,
  skiForm,
  skiRowProblems,
  type GridSkier,
} from "./grid-rows";

let n = 0;
const key = () => `k${++n}`;
const row = (o: Partial<ReturnType<typeof blankSkiRow>>) => ({ ...blankSkiRow(key()), ...o });
const team: GridSkier[] = [
  { id: "a", name: "Anna S.", first_name: "Anna", last_name: "Smith" },
  { id: "b", name: "Ben T.", first_name: "Ben", last_name: "Taylor" },
  { id: "c", name: "Ben K.", first_name: "Ben", last_name: "King" },
];

test("a skier is found by shown name, whole name, or a first name nobody else has", () => {
  assert.equal(matchSkier("anna s.", team), "a");
  assert.equal(matchSkier("Anna Smith", team), "a");
  assert.equal(matchSkier("Anna", team), "a");
  assert.equal(matchSkier("Ben", team), undefined);
  assert.equal(matchSkier("Ben King", team), "c");
  assert.equal(matchSkier("", team), null);
  assert.equal(matchSkier("Zoe", team), undefined);
});

test("grip types and makers are read leniently", () => {
  assert.equal(readCategory("Skins"), "skin");
  assert.equal(readCategory("Waxable (grip wax)"), "waxable");
  assert.equal(readCategory(""), null);
  assert.equal(readCategory("fishscale"), undefined);
  assert.equal(readBrand("fischer"), "Fischer");
  assert.equal(readBrand("kastle"), "Kästle");
  assert.equal(readBrand("Pogo"), "Pogo");
});

test("a row says what is missing; a skate pair has no grip type", () => {
  assert.deepEqual(skiRowProblems(blankSkiRow("x"), team), {});
  const p = skiRowProblems(row({ model: "Speedmax" }), team);
  assert.ok(p.skier && p.technique && p.brand);
  assert.ok(skiRowProblems(row({ skier: "Anna", technique: "skate", category: "skin", brand: "Fischer" }), team).category);
  assert.ok(skiRowProblems(row({ skier: "Anna", technique: "s", brand: "Fischer", length: "1.92" }), team).length);
  assert.deepEqual(skiRowProblems(row({ skier: "Anna", technique: "c", category: "zero", brand: "Madshus", length: "197" }), team), {});
});

test("a row goes through readSki as a form would, an unnamed pair named by maker and kind", () => {
  const r = row({ skier: "Anna", technique: "Classic", category: "skin", brand: "fischer", model: "twin skin", length: "192" });
  assert.equal(defaultSkiName(r), "Fischer skin");
  const res = readSki(skiForm(r, "00000000-0000-4000-8000-000000000001"));
  assert.ok(res.ski);
  assert.equal(res.ski.name, "Fischer skin");
  assert.equal(res.ski.category, "skin");
  assert.equal(res.ski.model, "Twin skin");
  assert.equal(res.ski.length_cm, 192);
  assert.equal(res.ski.skier_id, "00000000-0000-4000-8000-000000000001");
});

test("a pasted block with headings fills by name; extra cells go to notes", () => {
  const text = "Name\tMaker\tStyle\tGrip\tColour\nAnna\tFischer\tClassic\tSkin\tRed\nBen K.\tMadshus\tSkate\t\t\n";
  const out = placeSkiTable([blankSkiRow("r1")], parseTable(text), { row: 0, field: "skier" }, key);
  assert.equal(out.length, 2);
  assert.equal(out[0].skier, "Anna");
  assert.equal(out[0].brand, "Fischer");
  assert.equal(out[0].category, "Skin");
  assert.equal(out[0].notes, "Red");
  assert.equal(out[1].technique, "Skate");
});

test("a block with no headings fills across from where it landed", () => {
  const out = placeSkiTable([blankSkiRow("r1")], parseTable("Fischer\tSpeedmax\nAtomic\tRedster"), { row: 0, field: "brand" }, key);
  assert.deepEqual(
    out.map((r) => [r.brand, r.model]),
    [
      ["Fischer", "Speedmax"],
      ["Atomic", "Redster"],
    ],
  );
});
