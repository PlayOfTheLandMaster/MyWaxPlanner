import { test } from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { fitLines, labelPdf, printable, standsAlone, type PrintedLabel } from "./print";

const label: PrintedLabel = { shop: "Vernon Ski Shop", initials: "A.S.", under: "Ski ID K7M-4QX", url: "https://www.mywaxplanner.com/s/abcDEF123-_", logo: null };
// Every letter as wide as it is tall, so widths are easy to count.
const square = (t: string, size: number) => [...t].length * size;

test("the label's page is exactly the label, and the test sheet is Letter", async () => {
  const size = async (paper: "label" | "letter") => (await PDFDocument.load(await labelPdf(label, paper))).getPage(0).getSize();
  const l = await size("label");
  assert.ok(Math.abs(l.width - (54 * 72) / 25.4) < 0.01 && Math.abs(l.height - 72) < 0.01);
  assert.deepEqual(await size("letter"), { width: 612, height: 792 });
});

test("a name the font cannot write still prints", async () => {
  await labelPdf({ ...label, shop: "Łódź 東京 Ski", initials: "Ł.Å.", under: null }, "label");
  assert.equal(printable("Łódź 東京 Åre", (c) => c < "\u0100"), "Lódz Åre");
});

test("a shop's name takes the largest size that fits, and a very long one is cut", () => {
  assert.deepEqual(fitLines("Ski Shop", 80, square, [10, 5], 2), { size: 10, lines: ["Ski Shop"] });
  assert.deepEqual(fitLines("Vernon Ski Shop", 80, square, [10, 5], 2), { size: 10, lines: ["Vernon", "Ski Shop"] });
  assert.deepEqual(fitLines("Vernon Ski Shop", 80, square, [10, 5], 1), { size: 5, lines: ["Vernon Ski Shop"] });
  const cut = fitLines("Internationaler Skiverein von Oberstdorf", 50, square, [10, 5], 2);
  assert.equal(cut.size, 5);
  assert.ok(cut.lines.length === 2 && cut.lines.every((l) => l.endsWith("…") && square(l, 5) <= 50));
});

test("a wide logo stands alone; a round or squarish one keeps the shop's name", () => {
  assert.ok(standsAlone({ width: 1206, height: 420 }));
  assert.ok(!standsAlone({ width: 420, height: 420 }) && !standsAlone({ width: 600, height: 320 }));
});
