import { test } from "node:test";
import { byZone } from "./waxes-by-zone";
import assert from "node:assert/strict";
import { SHOP_HISTORY_SET, HISTORY_SET, historyRow, initialSort, type HistoryRow } from "./chart";
import { sortRows } from "@/lib/chart/columns";

const row: HistoryRow = {
  id: "s1",
  occurred_at: "2026-12-04T17:00:00Z",
  technique: "skate",
  mode: "recreational",
  skier_name: null,
  ski_name: "Race Skis",
  venue_name: "Canmore Nordic Centre",
  event_name: null,
  glide_rating: 4,
  grip_rating: null,
  kick_feel: null,
  snow_temp_c: -8,
  air_temp_c: 2,
  snow_type: null,
  snow_humidity_band: null,
  carry_day: 2,
};

test("the account holder's own sessions carry their name in the Skier column", () => {
  assert.equal(historyRow(row, "Finn P.").cells.skier?.text, "Finn P.");
  assert.equal(historyRow({ ...row, skier_name: "Anna E." }, "Finn P.").cells.skier?.text, "Anna E.");
});

test("cells read as the app writes them, and an empty one is a dash", () => {
  const c = historyRow(row, "Finn P.").cells;
  assert.equal(c.snow?.text, "−8");
  assert.equal(c.air?.text, "+2");
  assert.equal(c.glide?.text, "4/5");
  assert.equal(c.grip, null);
  assert.equal(c.glideWax, null);
  assert.equal(c.day?.text, "Day 2");
});

test("seven columns to start, Date fixed first, and the address's sort", () => {
  assert.deepEqual(HISTORY_SET.first, ["date", "venue", "ski", "snow", "glide", "grip", "strava", "pace"]);
  const order = HISTORY_SET.readOrder(["glide", "date", "venue"]);
  assert.equal(order[0], "date");
  assert.deepEqual(order.filter((k) => ["date", "glide", "venue"].includes(k)), ["date", "glide", "venue"], "the saved ones keep their order");
  assert.deepEqual(initialSort("glide"), { key: "glide", dir: "desc" });
  assert.deepEqual(initialSort("date"), { key: "date", dir: "desc" });
});

test("the skier's own answer has its columns, empty when they gave none", () => {
  const c = historyRow({ ...row, answer: { glide: 4, grip: 2, comment: "Slow uphill" } }, "Finn P.").cells;
  assert.equal(c.skierGlide?.text, "4/5");
  assert.equal(c.skierGrip?.text, "2/5");
  assert.equal(c.skierComment?.text, "Slow uphill");
  assert.equal(historyRow(row, "Finn P.").cells.skierGlide, null);
});

test("the Pace column shows min/km and sorts on seconds", () => {
  const cell = historyRow({ ...row, pace_s_per_km: 275 }, "Finn P.").cells.pace;
  assert.equal(cell?.text, "4:35 /km");
  assert.equal(cell?.sort, 275);
  assert.equal(historyRow(row, "Finn P.").cells.pace, null);
  assert.ok(HISTORY_SET.first.includes("pace"));
});

test("the Strava column holds the day's link, and only a Strava one", () => {
  const link = "https://strava.app.link/SodtYdUON8b";
  assert.equal(historyRow({ ...row, strava_url: link }, "Finn P.").cells.strava?.text, link);
  assert.equal(historyRow(row, "Finn P.").cells.strava, null);
  assert.equal(historyRow({ ...row, strava_url: "https://evil.example/x" }, "Finn P.").cells.strava, null);
});

test("a shop's chart has no Strava or Pace, even when an earlier choice saved them", () => {
  assert.deepEqual(SHOP_HISTORY_SET.first, ["date", "skier", "customerId", "transaction", "venue", "ski", "snow", "rated", "glide", "grip"]);
  assert.ok(!HISTORY_SET.columns.some((c) => c.key === "rated"), "a shop's only");
  assert.deepEqual(SHOP_HISTORY_SET.readColumns(["date", "strava", "pace", "day", "kick", "waxes"]), ["date", "glideWax", "gripWax"]);
  // A choice saved before Rated existed gets it before Glide, not at the foot of the list.
  const before = SHOP_HISTORY_SET.defaultOrder.filter((k) => k !== "rated");
  assert.deepEqual(SHOP_HISTORY_SET.readOrder(before), SHOP_HISTORY_SET.defaultOrder);
  assert.ok(!SHOP_HISTORY_SET.readOrder(["pace", "strava", "venue"]).some((k) => k === "pace" || k === "strava"));
  // Its Glide and Grip are the customer's already; the comment stays.
  const offered = SHOP_HISTORY_SET.columns.map((c) => c.key);
  assert.ok(!offered.includes("skierGlide") && !offered.includes("skierGrip") && offered.includes("skierComment"));
  assert.ok(HISTORY_SET.first.includes("strava") && HISTORY_SET.first.includes("pace"));
});

test("a shop's Grip is the rating, NA on skate skis, and a dash where nobody has rated it", () => {
  const grip = (r: Partial<typeof row> & { takes_grip?: boolean; grip_rating?: number | null }) => historyRow({ ...row, ...r }, "Shop").cells.grip;
  assert.equal(grip({ takes_grip: false, grip_rating: null })?.text, "NA");
  assert.equal(grip({ takes_grip: true, grip_rating: null }), null);
  assert.equal(grip({ takes_grip: true, grip_rating: 4 })?.text, "4/5");
  // An account that is not a shop never says NA.
  assert.equal(grip({ grip_rating: null }), null);
  const rows = [{ takes_grip: false, grip_rating: null }, { takes_grip: true, grip_rating: 2 }, { takes_grip: true, grip_rating: 5 }].map((r) => historyRow({ ...row, ...r }, "Shop"));
  for (const dir of ["asc", "desc"] as const) assert.equal(sortRows(rows, "grip", dir).at(-1)?.cells.grip?.text, "NA");
});

test("a shop's numbers are cells, sorted as numbers, and never offered to anyone else", () => {
  const cell = (n: string | null) => historyRow({ ...row, customer_id: "C-1042", transaction_no: n }, "Shop").cells;
  assert.equal(cell("INV-9").customerId?.text, "C-1042");
  assert.equal(cell("0042").transaction?.text, "0042");
  assert.ok(cell("INV-9").transaction!.sort! < cell("INV-10").transaction!.sort!);
  assert.equal(cell(null).transaction, null);
  assert.ok(!HISTORY_SET.columns.some((c) => c.key === "customerId" || c.key === "transaction"));
});

test("a shop's Venue says Waiting until the customer answers, then their place or a dash", () => {
  const venue = (r: Partial<HistoryRow>) => historyRow({ ...row, event_name: null, venue_name: null, ...r } as HistoryRow, "Shop").cells.venue;
  const answer = (place: string | null) => ({ glide: 4, grip: null, comment: null, place }) as HistoryRow["answer"];
  assert.deepEqual(venue({ takes_grip: false }), { text: "Waiting", sort: null });
  assert.equal(venue({ takes_grip: false, venue_name: "Canmore" })?.text, "Canmore");
  assert.equal(venue({ takes_grip: false, answer: answer("Lake Louise, AB") })?.text, "Lake Louise, AB");
  assert.equal(venue({ takes_grip: false, answer: answer(null) }), null);
  // An account that is not a shop keeps its dash.
  assert.equal(venue({}), null);
});

test("Rated is the customer's answer, not a rating the job already had", () => {
  const job = { id: "a", occurred_at: "2026-12-30T00:00:00Z", technique: "skate", mode: "recreational", glide_rating: 4 } as unknown as HistoryRow;
  assert.equal(historyRow(job, "Me").cells.rated?.text, "N");
  assert.equal(historyRow({ ...job, answer: { glide: 4, grip: null, comment: null } as HistoryRow["answer"] }, "Me").cells.rated?.text, "Y");
});

test("glide and grip waxes have a column each: a dash on classic with no grip wax, NA on skate", () => {
  const layer = (zone: "glide" | "grip", position: number, name: string) => ({ session_id: "a", zone, position, custom_product: null, product: { name, brand: { name: "Swix" } } });
  const waxes = byZone([layer("grip", 1, "V40"), layer("glide", 2, "PS8"), layer("glide", 1, "PS6"), { ...layer("glide", 3, ""), product: null, custom_product: " Home mix " }]).get("a");
  const cells = (r: Partial<HistoryRow>) => historyRow({ ...row, ...r }, "Finn P.").cells;
  const c = cells({ technique: "classic", waxes });
  assert.equal(c.glideWax?.text, "Swix PS6 · Swix PS8 · Home mix");
  assert.equal(c.gripWax?.text, "Swix V40");
  assert.equal(cells({ technique: "classic", waxes: { glide: "Swix PS8", grip: "" } }).gripWax, null);
  assert.deepEqual(cells({ technique: "skate" }).gripWax, { text: "NA", sort: null });
});

test("a choice saved with Waxes used shows both, in its place", () => {
  assert.deepEqual(HISTORY_SET.readColumns(["date", "waxes", "glide"]), ["date", "glide", "glideWax", "gripWax"]);
  assert.deepEqual(HISTORY_SET.readOrder(["date", "waxes", "venue"]).filter((k) => ["date", "venue", "glideWax", "gripWax"].includes(k)), ["date", "glideWax", "gripWax", "venue"]);
  assert.ok(!SHOP_HISTORY_SET.columns.some((c) => c.key === "kick"));
});
