import { test } from "node:test";
import assert from "node:assert/strict";
import {
  blankWaxRow,
  defaultPair,
  isEmptyJob,
  layersOf,
  matchWax,
  startDay,
  techniqueOf,
  tripDays,
  waxRowProblems,
  type Pair,
  copyRowTo,
  fillSuggestions,
  sameWaxFor,
  suggestionKind,
} from "./wax-rows";

const pairs: Pair[] = [
  { id: "c1", name: "Race classic", technique: "classic", skier_id: "anna" },
  { id: "s1", name: "Skate", technique: "skate", skier_id: "anna" },
  { id: "c2", name: "Classic", technique: "classic", skier_id: "ben" },
];

test("a row starts on the only pair, else the only one of the usual technique", () => {
  assert.equal(
    defaultPair(
      pairs.filter((p) => p.skier_id === "ben"),
      null,
    ),
    "c2",
  );
  assert.equal(
    defaultPair(
      pairs.filter((p) => p.skier_id === "anna"),
      "skate",
    ),
    "s1",
  );
  assert.equal(
    defaultPair(
      pairs.filter((p) => p.skier_id === "anna"),
      null,
    ),
    "",
  );
  assert.equal(defaultPair([], "classic"), "classic");
  assert.equal(defaultPair([], null), "");
});

test("a row left as filled in is not a job, and has nothing wrong", () => {
  const r = blankWaxRow("k", "anna", "");
  assert.ok(isEmptyJob(r));
  assert.deepEqual(waxRowProblems(r, pairs), {});
  assert.ok(isEmptyJob({ ...r, waxedBy: "Finn" }));
});

test("a row needs a pair (or classic or skate) and a wax; grip is for classic", () => {
  const r = { ...blankWaxRow("k", "anna", ""), notes: "x" };
  const p = waxRowProblems(r, pairs);
  assert.equal(p.ski, "Pick the pair of skis.");
  assert.equal(p.glide, "Add a glide or grip wax.");
  assert.equal(waxRowProblems({ ...r, ski: "c2", glide: "Blue" }, pairs).ski, "Pick one of this skier's pairs.");
  assert.equal(waxRowProblems({ ...r, ski: "s1", grip: "VR45" }, pairs).grip, "Grip wax is for classic skis.");
  assert.deepEqual(waxRowProblems({ ...r, ski: "c1", grip: "VR45" }, pairs), {});
  assert.equal(waxRowProblems({ ...blankWaxRow("k", "cara", ""), glide: "x" }, pairs).ski, "Pick classic or skate.");
  assert.deepEqual(waxRowProblems({ ...blankWaxRow("k", "cara", "skate"), glide: "x" }, pairs), {});
  assert.deepEqual(waxRowProblems({ ...r, skip: true }, pairs), {});
});

test("techniqueOf reads the pair or the no-pair choice", () => {
  assert.equal(techniqueOf("c1", pairs), "classic");
  assert.equal(techniqueOf("skate", pairs), "skate");
  assert.equal(techniqueOf("", pairs), null);
});

test("a typed wax matches the box by its full name, whatever the capitals and spaces", () => {
  const box = [{ id: "u1", label: "Swix TS Blue" }];
  assert.equal(matchWax("  swix ts   BLUE ", box)?.id, "u1");
  assert.equal(matchWax("Swix TS", box), null);
  assert.equal(matchWax("", box), null);
});

test("layers: glide, top coat, grip; a wax not in the box is kept by name", () => {
  const box = [{ id: "u1", label: "Swix TS Blue" }];
  const r = { ...blankWaxRow("k", "anna", "c1"), glide: "swix ts blue", topcoat: "Some  liquid", grip: "VR45" };
  assert.deepEqual(layersOf(r, box), [
    { zone: "glide", layer_role: "temperature", user_product_id: "u1", custom_product: null },
    { zone: "glide", layer_role: "top_coat", user_product_id: null, custom_product: "Some liquid" },
    { zone: "grip", layer_role: "kick", user_product_id: null, custom_product: "VR45" },
  ]);
});

test("trip days, and the day the grid opens on", () => {
  assert.deepEqual(tripDays("2026-12-30", "2027-01-02"), ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
  assert.deepEqual(tripDays("2027-01-05", null), ["2027-01-05"]);
  assert.equal(tripDays("2027-01-01", "2030-01-01").length, 31);
  const days = tripDays("2027-01-10", "2027-01-12");
  assert.equal(startDay(days, "2027-01-11"), "2027-01-11");
  assert.equal(startDay(days, "2026-12-01"), "2027-01-10");
  assert.equal(startDay(days, "2027-02-01"), "2027-01-12");
});

const kinds: Pair[] = [
  { id: "sk", name: "Skate", technique: "skate", skier_id: "a" },
  { id: "cw", name: "Classic", technique: "classic", skier_id: "b", category: "waxable" },
  { id: "cs", name: "Skins", technique: "classic", skier_id: "c", category: "skin" },
];

test("suggestionKind groups rows by skate, or classic and grip type", () => {
  assert.equal(suggestionKind("sk", kinds), "skate");
  assert.equal(suggestionKind("cw", kinds), "classic:waxable");
  assert.equal(suggestionKind("cs", kinds), "classic:skin");
  assert.equal(suggestionKind("classic", kinds), "classic:waxable");
  assert.equal(suggestionKind("", kinds), null);
});

test("fillSuggestions fills only empty rows, grip only on classic", () => {
  const rows = [
    blankWaxRow("1", "a", "sk"),
    blankWaxRow("2", "b", "cw"),
    { ...blankWaxRow("3", "b", "cw"), glide: "Typed" },
    { ...blankWaxRow("4", "c", "cs"), skip: true },
    blankWaxRow("5", "c", ""),
  ];
  const { rows: out, filled } = fillSuggestions(rows, kinds, {
    skate: { glide: "Blue", grip: "Kick" },
    "classic:waxable": { glide: "Green", grip: "VP40" },
  });
  assert.equal(filled, 2);
  assert.deepEqual(
    out.map((r) => [r.glide, r.grip]),
    [["Blue", ""], ["Green", "VP40"], ["Typed", ""], ["", ""], ["", ""]],
  );
});

test("copyRowTo and sameWaxFor give waxes to ticked rows, never grip to skate", () => {
  const rows = [{ ...blankWaxRow("1", "b", "cw"), glide: "G", topcoat: "T", grip: "K" }, blankWaxRow("2", "a", "sk"), blankWaxRow("3", "b", "classic")];
  const all = new Set(["1", "2", "3"]);
  const copied = copyRowTo(rows, rows[0], all, kinds);
  assert.deepEqual(copied.map((r) => [r.glide, r.topcoat, r.grip]), [["G", "T", "K"], ["G", "T", ""], ["G", "T", "K"]]);
  const same = sameWaxFor(rows, new Set(["2", "3"]), kinds, { glide: " X ", grip: "Y" });
  assert.deepEqual(same.map((r) => [r.glide, r.grip]), [["G", "K"], ["X", ""], ["X", "Y"]]);
});
