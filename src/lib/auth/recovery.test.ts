import { test } from "node:test";
import assert from "node:assert/strict";
import { isRecoverySession } from "./recovery";

const token = (payload: object) =>
  ["e30", Buffer.from(JSON.stringify(payload)).toString("base64url"), "sig"].join(".");

test("a session from a reset link is recognised by its amr", () => {
  assert.equal(isRecoverySession(token({ amr: [{ method: "recovery", timestamp: 1 }] })), true);
  assert.equal(isRecoverySession(token({ amr: ["recovery"] })), true);
});

test("any other session, or a token that cannot be read, is not", () => {
  assert.equal(isRecoverySession(token({ amr: [{ method: "password", timestamp: 1 }] })), false);
  assert.equal(isRecoverySession(token({ amr: [{ method: "otp" }] })), false);
  assert.equal(isRecoverySession(token({})), false);
  assert.equal(isRecoverySession("not-a-token"), false);
  assert.equal(isRecoverySession("a.%%%.c"), false);
  assert.equal(isRecoverySession(undefined), false);
});
