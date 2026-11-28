import { test } from "node:test";
import assert from "node:assert/strict";
import { exifOrientation, orientedDraw } from "./orientation";

// A 2 × 1 JPEG tagged Orientation 6 ("turn 90° clockwise"), as an iPad held upright writes it.
const TAGGED_6 =
  "/9j/4AAQSkZJRgABAQAAAQABAAD/4QAiRXhpZgAATU0AKgAAAAgAAQESAAMAAAABAAYAAAAAAAD/2wBDABALDA4MChAODQ4SERATGCgaGBYWGDEjJR0oOjM9PDkzODdASFxOQERXRTc4UG1RV19iZ2hnPk1xeXBkeFxlZ2P/2wBDARESEhgVGC8aGi9jQjhCY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2P/wAARCAABAAIDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDFoooryz7w/9k=";

const bytes = (b64: string) => new Uint8Array(Buffer.from(b64, "base64"));

test("reads the orientation tag of a JPEG", () => {
  assert.equal(exifOrientation(bytes(TAGGED_6)), 6);
});

test("no tag, or not a JPEG, means upright", () => {
  assert.equal(exifOrientation(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2])), 1);
  assert.equal(exifOrientation(new Uint8Array([0x89, 0x50, 0x4e, 0x47])), 1);
  assert.equal(exifOrientation(new Uint8Array([])), 1);
});

test("a truncated file does not throw", () => {
  assert.equal(exifOrientation(bytes(TAGGED_6).slice(0, 30)), 1);
});

test("a sideways orientation swaps the canvas's sides", () => {
  assert.deepEqual(orientedDraw(6, 1200, 900), { width: 900, height: 1200, transform: [0, 1, -1, 0, 900, 0] });
  assert.deepEqual(orientedDraw(3, 1200, 900).width, 1200);
  assert.deepEqual(orientedDraw(1, 1200, 900).transform, [1, 0, 0, 1, 0, 0]);
});
