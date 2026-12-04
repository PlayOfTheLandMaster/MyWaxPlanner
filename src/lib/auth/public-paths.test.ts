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
