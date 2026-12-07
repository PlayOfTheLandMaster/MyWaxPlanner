import { test } from "node:test";
import assert from "node:assert/strict";
import { fallbackOf, withFallback } from "./thumb-fallback";

const thumb = "https://x.supabase.co/storage/v1/render/image/sign/wax-photos/a/b.jpg?token=t1";
const full = "https://x.supabase.co/storage/v1/object/sign/wax-photos/a/b.jpg?token=t2&x=1#y";

test("the full photo's link rides on the thumbnail's and comes back intact", () => {
  const src = withFallback(thumb, full);
  assert.ok(src.startsWith(`${thumb}#`));
  assert.equal(fallbackOf(src), full);
});

test("a link with no fallback is left alone", () => {
  assert.equal(withFallback(thumb, undefined), thumb);
  assert.equal(fallbackOf(thumb), null);
});
