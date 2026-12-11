import { test } from "node:test";
import assert from "node:assert/strict";
import { passwordRefusal, readNewPassword } from "./new-password";

test("a new password must be long enough and typed the same twice", () => {
  assert.deepEqual(readNewPassword("", ""), { error: "Type a new password." });
  assert.deepEqual(readNewPassword("short", "short"), { error: "Use a password of at least 10 characters." });
  assert.deepEqual(readNewPassword("long enough", "long enougj"), { error: "The two passwords are not the same. Type them again." });
  assert.deepEqual(readNewPassword("long enough", "long enough"), { password: "long enough" });
});

test("a leaked password is refused in plain words, other refusals pass through", () => {
  const leaked = "That password has appeared in a public data leak, so it can't be used. Choose a different one.";
  assert.equal(passwordRefusal({ code: "weak_password", message: "Password is known to be weak and easy to guess" }), leaked);
  assert.equal(passwordRefusal({ message: "Password is known to be weak and easy to guess, please choose a different one." }), leaked);
  assert.equal(passwordRefusal({ message: "Email rate limit exceeded" }), "Email rate limit exceeded");
});
