import { test } from "node:test";
import assert from "node:assert/strict";
import { blankRow, duplicates, parseTable, placeTable, readRole, readTechnique, readTick, rowProblems, shownName, uniqueName } from "./rows";

let n = 0;
const key = () => `k${++n}`;
const row = (o: Partial<ReturnType<typeof blankRow>>) => ({ ...blankRow(key()), ...o });

test("a blank row has no problems, a half-filled one says what is missing", () => {
  assert.deepEqual(rowProblems(blankRow("a")), {});
  const p = rowProblems(row({ email: "anna" }));
  assert.ok(p.first && p.last && p.email);
  assert.deepEqual(rowProblems(row({ first: "Anna", last: "S", role: "Parent contact", technique: "c", consent: "yes" })), {});
});

test("roles, techniques and ticks are read leniently", () => {
  assert.equal(readRole("athlete"), "athlete");
  assert.equal(readRole("Parent"), "parent");
  assert.equal(readRole(""), null);
  assert.equal(readRole("boss"), undefined);
  assert.equal(readTechnique("Skate"), "skate");
  assert.equal(readTechnique("both"), undefined);
  assert.equal(readTick("Y"), true);
  assert.equal(readTick(""), false);
  assert.equal(readTick("maybe"), null);
});

test("names are shown as first name and initial, and a taken one is made unique", () => {
  assert.equal(shownName(" Anna ", "smith"), "Anna S.");
  const taken = new Set(["anna s."]);
  assert.equal(uniqueName("Anna", "Smith", taken), "Anna Sm.");
  taken.add("anna sm.").add("anna smi.").add("anna smit.").add("anna smith");
  assert.equal(uniqueName("Anna", "Smith", taken), "Anna S. (2)");
  assert.equal(uniqueName("Anna", "S", new Set(["anna s."])), "Anna S. (2)");
});

test("a spreadsheet paste lands where it was pasted and adds rows", () => {
  const rows = [blankRow("a")];
  const out = placeTable(rows, parseTable("Ben\tJones\tU16\nCara\tLee\tU14\n"), { row: 0, field: "first" }, key);
  assert.equal(out.length, 2);
  assert.deepEqual([out[1].first, out[1].last, out[1].group], ["Cara", "Lee", "U14"]);
});

test("a header line places columns by name, and extra cells go to notes", () => {
  const text = "Email\tFirst Name\tSurname\tShoe size\nben@x.ca\tBen\tJones\t42\n";
  const out = placeTable([blankRow("a")], parseTable(text), { row: 0, field: "group" }, key);
  assert.deepEqual([out[0].first, out[0].last, out[0].email, out[0].notes], ["Ben", "Jones", "ben@x.ca", "42"]);
});

test("a full name in one column is split", () => {
  const out = placeTable([blankRow("a")], parseTable("Anna Maria Smith\n"), { row: 0, field: "first" }, key);
  assert.deepEqual([out[0].first, out[0].last], ["Anna Maria", "Smith"]);
});

test("a CSV with quotes and commas inside is read whole", () => {
  assert.deepEqual(parseTable('first,last,notes\n"Anna","Smith","likes ""warm"" wax, mostly"\n'), [
    ["first", "last", "notes"],
    ["Anna", "Smith", 'likes "warm" wax, mostly'],
  ]);
});

test("a duplicate is a name on the account or earlier in the grid", () => {
  const a = row({ first: "Anna", last: "Eriksson" });
  const b = row({ first: "Ben", last: "J" });
  const c = row({ first: "ben", last: "Jones" });
  const d = duplicates([a, b, c], ["Anna E."]);
  assert.equal(d.get(a.key), "Anna E.");
  assert.equal(d.has(b.key), false);
  assert.equal(d.get(c.key), "Ben J.");
});
