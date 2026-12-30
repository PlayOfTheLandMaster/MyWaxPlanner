import { test } from "node:test";
import assert from "node:assert/strict";
import { isLabelCode, labelDay, labelFilename, labelShortDay, labelSnow, labelUrl, labelWaxes, readInitials, readWebsite, shownWebsite, type LabelLayer, readLabelLink } from "./view";

const layer = (zone: "glide" | "grip", position: number, layer_role: string | null, wax: string | null): LabelLayer => ({ zone, position, layer_role, wax });

test("the finishing glide leads, the layers under it follow, and grip comes last", () => {
  const w = labelWaxes(
    [layer("glide", 1, "cleaning", "Cleaner"), layer("glide", 2, "base", "Base"), layer("glide", 3, "temperature", "Blue"), layer("glide", 4, "top_coat", "Block"), layer("grip", 1, "kick", "Stick"), layer("grip", 2, "skin_care", "Care")],
    "A.S.",
  );
  assert.deepEqual(w, { heading: "Finishing glide for A.S.", name: "Block", under: [["Glide wax", "Blue"], ["Base wax", "Base"], ["Grip wax", "Stick"]] });
});

test("grip alone is called grip, and no wax says so", () => {
  assert.equal(labelWaxes([layer("grip", 1, "kick", "Stick")], "A.S.").heading, "Grip wax for A.S.");
  assert.equal(labelWaxes([layer("glide", 1, null, " ")], "A.S.").name, "No wax listed");
});

test("a private wax names nothing", () => {
  assert.deepEqual(labelWaxes(null, "A.S."), { heading: "Wax", name: "Private", under: [] });
});

test("conditions leave out what was not saved, and an estimate says so", () => {
  assert.deepEqual(labelSnow({ air_temp_c: -7, snow_temp_c: -9, snow_temp_estimated: true, snow_type: "wet", snow_humidity_band: null }), [
    ["Snow", "−9 °C (estimated)"],
    ["Snow type", "Wet / corn"],
  ]);
});

test("the day is the shop's, not the server's", () => {
  // 8 pm in Vancouver on the 2nd is already the 3rd in UTC.
  assert.equal(labelDay("2027-01-03T04:00:00Z", "America/Vancouver"), "Saturday 2 January 2027");
  assert.equal(labelDay("2027-01-03T04:00:00Z", "America/Vancouver", false), "2 January 2027");
  assert.equal(labelDay("2027-01-03T04:00:00Z", "Not/AZone", false), "3 January 2027");
});

test("a printed code always points at the live www address, short enough for the label", () => {
  const url = labelUrl("https://mywaxplanner.com", "abcDEF123-_", true);
  assert.equal(url, "https://www.mywaxplanner.com/s/abcDEF123-_");
  // Version 3 at level M holds 42 bytes; one more and every dot shrinks.
  assert.ok(url.length <= 42);
  assert.equal(labelUrl("http://localhost:3100/", "abcDEF123-_", false), "http://localhost:3100/s/abcDEF123-_");
  assert.ok(isLabelCode("abcDEF123-_") && !isLabelCode("sample") && !isLabelCode("abcDEF123-_x"));
});

test("initials never keep a name", () => {
  for (const [typed, want] of [["AS", "A.S."], ["a.s.", "A.S."], ["Anna S.", "A.S."], ["Anna", "A."], ["Mary Jane van Berg", "M.J.V."], ["Åse Ø", "Å.Ø."], ["Jean-Luc P.", "J.L.P."], ["  ", null], ["12", null]] as const) {
    assert.equal(readInitials(typed), want, typed);
  }
});

test("a website is a web address, with or without https", () => {
  assert.deepEqual(readWebsite("www.shop.ca"), { url: "https://www.shop.ca" });
  assert.deepEqual(readWebsite("https://shop.ca/nordic/"), { url: "https://shop.ca/nordic" });
  assert.deepEqual(readWebsite(" "), { url: null });
  for (const bad of ["javascript:alert(1)", "shop", "my shop.ca", "https://a:b@shop.ca", "mailto:a@shop.ca"]) assert.ok("error" in readWebsite(bad), bad);
  assert.equal(shownWebsite("https://www.shop.ca"), "www.shop.ca");
});

test("the printed day is short, and the file's name is plain", () => {
  assert.equal(labelShortDay("2027-09-03T04:00:00Z", "America/Vancouver"), "2 Sep 2027");
  assert.equal(labelShortDay("2027-05-03T12:00:00Z", "UTC"), "3 May 2027");
  assert.equal(labelFilename("Å.S.", "2 Sep 2027"), "ski-label-AS-2-Sep-2027.pdf");
  assert.equal(labelFilename("Ø.", null), "ski-label.pdf");
});

test("a scanned label gives its code, and nothing else does", () => {
  for (const t of ["https://www.mywaxplanner.com/s/abcDEF123-_", " www.mywaxplanner.com/s/abcDEF123-_/ ", "http://localhost:3100/s/abcDEF123-_", "/s/abcDEF123-_"]) assert.equal(readLabelLink(t), "abcDEF123-_");
  for (const t of ["abcDEF123-_", "C-1042", "K7M-4QX", "Anna", "", "https://www.mywaxplanner.com/s/sample", "https://www.mywaxplanner.com/s/abcDEF123-_/x"]) assert.equal(readLabelLink(t), null);
});
