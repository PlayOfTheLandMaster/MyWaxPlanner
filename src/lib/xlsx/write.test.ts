import assert from "node:assert/strict";
import { test } from "node:test";
import { crc32, inflateRawSync } from "node:zlib";
import { columnName, daySerial, xlsx } from "./write";

/** Reads the zip back by its own list, checking each file's checksum. */
function files(book: Buffer): Map<string, string> {
  const end = book.length - 22;
  let at = book.readUInt32LE(end + 16);
  const out = new Map<string, string>();
  for (let n = book.readUInt16LE(end + 10); n > 0; n--) {
    const [crc, size, nameLength, start] = [book.readUInt32LE(at + 16), book.readUInt32LE(at + 20), book.readUInt16LE(at + 28), book.readUInt32LE(at + 42)];
    const plain = inflateRawSync(book.subarray(start + 30 + nameLength, start + 30 + nameLength + size));
    assert.equal(crc32(plain), crc);
    out.set(book.toString("utf8", at + 46, at + 46 + nameLength), plain.toString("utf8"));
    at += 46 + nameLength;
  }
  assert.equal(at, end);
  return out;
}
const sheet = (rows: Parameters<typeof xlsx>[2]) => files(xlsx("Jobs", ["A", "B"], rows)).get("xl/worksheets/sheet1.xml")!;

test("columns and days are counted as Excel counts them", () => {
  assert.deepEqual([0, 25, 26, 701, 702].map(columnName), ["A", "Z", "AA", "ZZ", "AAA"]);
  assert.equal(daySerial("1900-03-01"), 61);
  assert.equal(daySerial("2026-12-29"), 46385);
});

test("text stays text, zeros and all, and never a formula", () => {
  const x = sheet([["0042", "=1+1"]]);
  assert.match(x, /r="A2" t="inlineStr"><is><t xml:space="preserve">0042</);
  assert.match(x, />=1\+1</);
  assert.ok(!x.includes("<f>"));
});

test("a number and a day are values, an empty cell is left out", () => {
  const x = sheet([[4, { day: "2026-12-29" }], [null, ""]]);
  assert.match(x, /<c r="A2"><v>4<\/v><\/c><c r="B2" s="1"><v>46385<\/v><\/c>/);
  assert.match(x, /<row r="3"><\/row>/);
});

test("signs and unreadable characters cannot break the file", () => {
  assert.match(sheet([["Zoë <b> & \u0000\u0008\ud800 🎿", null]]), />Zoë &lt;b&gt; &amp; � 🎿</);
});
