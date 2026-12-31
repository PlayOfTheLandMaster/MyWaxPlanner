// A ski label as it is printed: 54 × 25.4 mm (the owner's weatherproof poly
// labels, 1 × 2⅛ in), black only, as a label printer prints nothing else. The
// layout is the owner's sample: the shop, the initials, the Ski ID and
// MyWaxPlanner.com on the left, the QR code on the right.

import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import QRCode from "qrcode";

export const LABEL_MM = { width: 54, height: 25.4 };
const mm = (n: number) => (n * 72) / 25.4;
const PAD = 1.5;
const QR = 22.4;
const GAP = 1;
const BLACK = rgb(0, 0, 0);

export type PrintedLabel = {
  shop: string;
  initials: string;
  /** "Ski ID K7M-4QX". On a label made for one wax job, the day it was waxed: a pair's own is printed once, so a day would soon be wrong. */
  under: string | null;
  url: string;
  /** Grey, on white, as a PNG; null for a shop with no logo. */
  logo: Uint8Array | null;
};

/** Letters the built-in font has: accents stay ("Åre"), others lose theirs, and what is left is dropped rather than failing the print. */
export function printable(text: string, has: (c: string) => boolean): string {
  const other: Record<string, string> = { Ł: "L", ł: "l", Đ: "D", đ: "d", "‑": "-", "\u202f": " ", "\u2009": " " };
  return [...text.normalize("NFC")]
    .map((c) => (has(c) ? c : [...(other[c] ?? c.normalize("NFD"))].filter(has).join("")))
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

/** Text in the largest size that fits in `lines` lines; a name too long even at the smallest is cut with "…". */
export function fitLines(text: string, width: number, measure: (t: string, size: number) => number, sizes: number[], lines: number): { size: number; lines: string[] } {
  const words = text.split(" ").filter(Boolean);
  let out: string[] = [];
  for (const size of sizes) {
    out = [];
    for (const w of words) {
      const longer = out.length ? `${out[out.length - 1]} ${w}` : w;
      if (out.length && measure(longer, size) <= width) out[out.length - 1] = longer;
      else out.push(w);
    }
    if (out.length <= lines && out.every((l) => measure(l, size) <= width)) return { size, lines: out };
  }
  const size = sizes[sizes.length - 1];
  const kept = out.slice(0, lines);
  return {
    size,
    lines: kept.map((l, i) => {
      const more = i === lines - 1 && out.length > lines;
      if (!more && measure(l, size) <= width) return l;
      let cut = [...l];
      while (cut.length > 1 && measure(`${cut.join("")}…`, size) > width) cut = cut.slice(0, -1);
      return `${cut.join("").trimEnd()}…`;
    }),
  };
}

/** A wide logo carries the shop's name already, so it goes on the label without the name typed beside it (the owner's yes). */
export const standsAlone = (logo: { width: number; height: number }) => logo.width >= 2 * logo.height;

/** One label with its bottom left corner at x, y (points). */
async function draw(doc: PDFDocument, page: PDFPage, font: PDFFont, l: PrintedLabel, x: number, y: number) {
  const has = (c: string) => {
    try {
      font.encodeText(c);
      return true;
    } catch {
      return false;
    }
  };
  const write = (t: string, size: number, left: number, base: number) => page.drawText(t, { x: x + left, y: y + base, size, font, color: BLACK });
  const top = mm(LABEL_MM.height - PAD);
  const wide = mm(LABEL_MM.width - 2 * PAD - QR - GAP);

  let nameAt: number | null = mm(PAD);
  if (l.logo) {
    const image = await doc.embedPng(l.logo);
    const alone = standsAlone(image);
    // A logo beside the name may take up to half the column, so the name keeps the rest.
    const box = image.scaleToFit(alone ? wide : wide / 2, mm(8.5));
    page.drawImage(image, { x: x + mm(PAD), y: y + top - box.height, width: box.width, height: box.height });
    nameAt = alone ? null : nameAt + box.width + mm(1.2);
  }
  if (nameAt !== null) {
    const left = nameAt;
    const name = fitLines(printable(l.shop, has), mm(PAD) + wide - left, (t, s) => font.widthOfTextAtSize(t, s), [10, 9, 8, 7, 6], 3);
    // Three lines only where they are small enough to stay above the initials.
    name.lines.forEach((t, i) => write(t, name.size, left, top - name.size * 0.74 - i * name.size * 1.08));
  }

  write(printable(l.initials, has), 17, mm(PAD), mm(PAD) + 19.5);
  if (l.under) write(printable(l.under, has), 8.5, mm(PAD), mm(PAD) + 9.5);
  write("MyWaxPlanner.com", 7.5, mm(PAD), mm(PAD) + 0.5);

  // One shape for the whole code: separate squares show hairlines between them when a printer rounds.
  const code = QRCode.create(l.url, { errorCorrectionLevel: "M" }).modules;
  const dot = mm(QR) / (code.size + 4);
  let path = "";
  for (let r = 0; r < code.size; r++) {
    for (let c = 0; c < code.size; c++) {
      let run = 0;
      while (c + run < code.size && code.get(r, c + run)) run++;
      if (run) path += `M${c} ${r}h${run}v1h-${run}z`;
      c += run;
    }
  }
  page.drawSvgPath(path, { x: x + mm(LABEL_MM.width - PAD - QR) + 2 * dot, y: y + mm(PAD + QR) - 2 * dot, scale: dot, color: BLACK, borderWidth: 0 });
}

/** The label as a PDF: one label-sized page, or on ordinary Letter paper at its true size, to try before buying a label printer. */
export async function labelPdf(l: PrintedLabel, paper: "label" | "letter"): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle("Ski label");
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const w = mm(LABEL_MM.width);
  const h = mm(LABEL_MM.height);
  if (paper === "label") {
    await draw(doc, doc.addPage([w, h]), font, l, 0, 0);
    return doc.save();
  }
  const page = doc.addPage([612, 792]);
  const plain = await doc.embedFont(StandardFonts.Helvetica);
  const say = (t: string, y: number) => page.drawText(t, { x: 45, y, size: 11, font: plain, color: BLACK });
  say("Print at 100% (actual size), not “fit to page”. Cut along the dashes and scan it.", 730);
  page.drawRectangle({ x: 45, y: 700 - h, width: w, height: h, borderColor: rgb(0.5, 0.5, 0.5), borderWidth: 0.5, borderDashArray: [3, 3] });
  await draw(doc, page, font, l, 45, 700 - h);
  const rule = 670 - h;
  page.drawLine({ start: { x: 45, y: rule }, end: { x: 45 + mm(50), y: rule }, thickness: 1, color: BLACK });
  for (const at of [0, 50]) page.drawLine({ start: { x: 45 + mm(at), y: rule - 4 }, end: { x: 45 + mm(at), y: rule + 4 }, thickness: 1, color: BLACK });
  say("This line should measure 50 mm. If not, it was not printed at 100%.", rule - 20);
  return doc.save();
}
