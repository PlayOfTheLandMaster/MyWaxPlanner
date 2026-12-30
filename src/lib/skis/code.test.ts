import { test } from "node:test";
import assert from "node:assert/strict";
import { readSkiCode, showSkiCode } from "./code";

test("a Ski ID is shown in two halves and read back however it is typed", () => {
  assert.equal(showSkiCode("K7M4QX"), "K7M-4QX");
  for (const typed of ["K7M-4QX", "k7m-4qx", " K7M4QX ", "k7m 4qx"]) assert.equal(readSkiCode(typed), "K7M4QX");
});

test("a name, a Customer ID or a letter never used is not a Ski ID", () => {
  for (const typed of ["", "Anna B", "C-1042", "K7M-4QO", "K7M-4Q", "K7M-4QXX", "K-7M4QX", "Olsson"]) assert.equal(readSkiCode(typed), null);
});
