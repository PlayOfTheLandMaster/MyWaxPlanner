import assert from "node:assert/strict";
import { test } from "node:test";
import { JOB_HEADERS, containing, contains, finishingGlide, fullName, inRange, jobRows, readDay, readNumber, wideRange, type ShopJob } from "./shop-jobs";

const layer = (position: number, layer_role: string, custom_product: string, zone: "glide" | "grip" = "glide") => ({ zone, position, layer_role, custom_product, product: null });
const job = (o: Partial<ShopJob> = {}): ShopJob => ({
  id: "1",
  occurred_at: "2027-01-02T17:00:00Z",
  waxed_at: "2026-12-30T05:30:00Z",
  awaiting_ski: false,
  technique: "skate",
  skier_id: "s1",
  transaction_no: "T-9",
  ski_id: null,
  waxed_by: "Kim",
  glide_rating: null,
  grip_rating: null,
  expected_temp_c: null,
  hot_box: false,
  rating: null,
  notes: null,
  venue_label: null,
  ski: { name: "Fischer skate" },
  venue: { name: "Canmore" },
  skier: { name: "Anna S.", first_name: "Anna", last_name: "Smith" },
  layers: [layer(1, "base", "Base"), layer(2, "temperature", "Blue")],
  ...o,
});

test("a number is any text, trimmed, and empty is none", () => {
  assert.deepEqual(readNumber("  00-A 7 ", "Customer ID"), { value: "00-A 7" });
  assert.deepEqual(readNumber("  ", "Customer ID"), { value: null });
  assert.ok("error" in readNumber("https://www.mywaxplanner.com/s/abcDEF123-_", "Customer ID"));
  assert.match((readNumber("x".repeat(61), "Customer ID") as { error: string }).error, /Customer ID.*60/);
});

test("a search takes % and _ as they are typed", () => {
  assert.equal(containing("5_0%\\"), "%5\\_0\\%\\\\%");
  assert.ok(contains("CUST-42", "st-4"));
  assert.ok(!contains(null, "4"));
});

test("only real days are taken", () => {
  assert.equal(readDay("2026-12-29"), "2026-12-29");
  assert.equal(readDay("2026-02-30"), null);
  assert.equal(readDay("29/12/2026"), null);
});

test("the day waxed is the reader's, and the wide range always holds it", () => {
  const j = job(); // 22:30 on the 29th in Edmonton
  assert.ok(inRange(j, "2026-12-29", "2026-12-29", "America/Edmonton"));
  assert.ok(!inRange(j, "2026-12-30", "2026-12-30", "America/Edmonton"));
  const w = wideRange("2026-12-29", "2026-12-29");
  assert.ok(w.from < j.waxed_at! && j.waxed_at! < w.to);
});

test("the whole name when both halves are there, else the shown one", () => {
  assert.equal(fullName(job().skier, "Me"), "Anna Smith");
  assert.equal(fullName({ name: "Anna S.", first_name: "Anna", last_name: null }, "Me"), "Anna S.");
  assert.equal(fullName(null, "Sam T."), "Sam T.");
});

test("the finishing glide is the last glide, never a grip wax", () => {
  assert.equal(finishingGlide(job().layers), "Blue");
  assert.equal(finishingGlide([layer(1, "kick", "Violet", "grip")]), null);
});

test("a row a wax job, oldest first, rated or not", () => {
  const rows = jobRows([job(), job({ waxed_at: "2026-12-01T18:00:00Z", transaction_no: null, awaiting_ski: true, venue: null })], new Map([["s1", "0042"]]), "America/Edmonton", "Me");
  assert.ok(rows.every((r) => r.length === JOB_HEADERS.length));
  const [rated] = jobRows([job({ rating: { glide: 4, grip: null, comment: "Fast", skied_on: "2027-01-03", place: "Canmore", air_temp_c: "-6.0", snow_temp_c: null, created_at: "" } })], new Map(), "UTC", "Me");
  assert.deepEqual(rated.slice(-4), [{ day: "2027-01-03" }, "Canmore", -6, "Fast"]);
  assert.deepEqual(rows[0].slice(0, 8), [{ day: "2026-12-01" }, "0042", null, "Anna Smith", "Fischer skate", "Blue", null, null]);
  assert.deepEqual(rows[1].slice(0, 8), [{ day: "2026-12-29" }, "0042", "T-9", "Anna Smith", "Fischer skate", "Blue", { day: "2027-01-02" }, "Canmore"]);
});

test("the Grip rating says NA on skate skis only, and is empty on classic where nobody has rated it", () => {
  const at = JOB_HEADERS.indexOf("Grip rating");
  const grip = (j: Partial<ShopJob>) => jobRows([job(j)], new Map(), "UTC", "Me")[0][at];
  const layers = [layer(1, "temperature", "Blue"), layer(1, "kick", "Violet", "grip")];
  assert.equal(grip({ technique: "skate", layers: [layers[0]] }), "NA");
  assert.equal(grip({ technique: "classic", layers: [layers[0]] }), null);
  assert.equal(grip({ technique: "classic", layers }), null);
  assert.equal(grip({ technique: "classic", layers, grip_rating: 3 }), 3);
});
