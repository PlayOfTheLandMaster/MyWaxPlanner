import { test } from "node:test";
import assert from "node:assert/strict";
import { feedbackUrl, isToken, linkState, originFrom, readFeedback } from "./links";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

test("a token is the database's shape and nothing else", () => {
  assert.equal(isToken("Ab3_-Ab3_-Ab3_-Ab3_-Ab3_"), true);
  assert.equal(isToken("short"), false);
  assert.equal(isToken("Ab3_-Ab3_-Ab3_-Ab3_-Ab3/"), false);
  assert.equal(isToken("../../etc/passwd/xxxxxxxxxxxx"), false);
});

test("the link is built on the address the app is used at", () => {
  const h = (o: Record<string, string>) => ({ get: (k: string) => o[k] ?? null });
  assert.equal(originFrom(h({ host: "www.mywaxplanner.com", "x-forwarded-proto": "https" })), "https://www.mywaxplanner.com");
  assert.equal(originFrom(h({ host: "localhost:3000" })), "http://localhost:3000");
  assert.equal(feedbackUrl("https://a.b/", "tok"), "https://a.b/feedback/tok");
});

test("a link is open until used or 14 days have passed", () => {
  const now = new Date("2026-12-10T12:00:00Z");
  assert.equal(linkState({ used_at: null, expires_at: "2026-12-24T12:00:00Z" }, now), "open");
  assert.equal(linkState({ used_at: "2026-12-10T11:00:00Z", expires_at: "2026-12-24T12:00:00Z" }, now), "used");
  assert.equal(linkState({ used_at: null, expires_at: "2026-12-10T12:00:00Z" }, now), "expired");
});

test("Glide is needed, Grip only when asked, the comment is optional", () => {
  assert.deepEqual(readFeedback(form({ glide: "4" }), false), { glide: 4, grip: null, comment: null });
  assert.deepEqual(readFeedback(form({}), false), { error: "Choose a number for Glide." });
  assert.deepEqual(readFeedback(form({ glide: "4" }), true), { error: "Choose a number for Grip." });
  assert.deepEqual(readFeedback(form({ glide: "4", grip: "2", comment: "  Slow uphill " }), true), {
    glide: 4,
    grip: 2,
    comment: "Slow uphill",
  });
  // A grip answer on a job with no grip wax is ignored, not refused.
  assert.deepEqual(readFeedback(form({ glide: "5", grip: "1" }), false), { glide: 5, grip: null, comment: null });
  assert.deepEqual(readFeedback(form({ glide: "6" }), false), { error: "Choose a number for Glide." });
  assert.ok("error" in readFeedback(form({ glide: "3", comment: "x".repeat(501) }), false));
});
