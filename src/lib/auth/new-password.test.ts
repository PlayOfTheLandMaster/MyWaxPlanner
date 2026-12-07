import { test } from "node:test";
import assert from "node:assert/strict";
import { readNewPassword } from "./new-password";

test("a new password must be long enough and typed the same twice", () => {
  assert.deepEqual(readNewPassword("", ""), { error: "Type a new password." });
  assert.deepEqual(readNewPassword("short", "short"), { error: "Use a password of at least 8 characters." });
  assert.deepEqual(readNewPassword("long enough", "long enougj"), { error: "The two passwords are not the same. Type them again." });
  assert.deepEqual(readNewPassword("long enough", "long enough"), { password: "long enough" });
});
