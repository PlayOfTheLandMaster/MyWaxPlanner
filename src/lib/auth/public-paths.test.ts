import { test } from "node:test";
import assert from "node:assert/strict";
import { isPublicPath } from "./public-paths";

test("signing in and the email link are open to a signed-out visitor", () => {
  for (const p of ["/login", "/login/", "/auth/confirm", "/auth"]) assert.equal(isPublicPath(p), true, p);
});

test("every screen of the app needs a session", () => {
  for (const p of ["/", "/wax-box", "/history/abc", "/account", "/loginx", "/authors", "/plan/start"]) {
    assert.equal(isPublicPath(p), false, p);
  }
});

test("a skier's feedback link opens with no session", () => {
  assert.equal(isPublicPath("/feedback/abc123"), true);
  assert.equal(isPublicPath("/feedbacks"), false);
});

test("Stripe's messages arrive with no session, and nothing else under /api does", () => {
  assert.equal(isPublicPath("/api/stripe/webhook"), true);
  assert.equal(isPublicPath("/api/stripe"), false);
  assert.equal(isPublicPath("/api/wax-scan"), false);
});

test("the sample ski label opens with no session, and no other label page yet", () => {
  assert.equal(isPublicPath("/s/sample"), true);
  assert.equal(isPublicPath("/s/abc123"), false);
  assert.equal(isPublicPath("/sessions"), false);
});
