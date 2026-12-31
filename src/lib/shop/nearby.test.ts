import assert from "node:assert/strict";
import { test } from "node:test";
import { kmApart, nearbyIds } from "./nearby";

const canmore = { id: "canmore", latitude: 51.0887, longitude: -115.3893 };
const louise = { id: "louise", latitude: 51.4254, longitude: -116.1773 };
const shark = { id: "shark", latitude: 50.8655, longitude: -115.4165 };
const kimberley = { id: "kimberley", latitude: 49.68, longitude: -115.98 };
const davos = { id: "davos", latitude: 46.79, longitude: 9.82 };
const all = [davos, kimberley, louise, shark, canmore];

test("a distance is about right", () => {
  assert.ok(Math.abs(kmApart(canmore, louise) - 66) < 3);
  assert.equal(kmApart(canmore, canmore), 0);
});

test("only places near home are listed, home first and then nearest", () => {
  assert.deepEqual(nearbyIds(all, "canmore", []), ["canmore", "shark", "louise"]);
});

test("the last place used stays, however far away", () => {
  assert.deepEqual(nearbyIds(all, "canmore", ["kimberley", null, undefined, "gone"]), ["canmore", "shark", "louise", "kimberley"]);
});

test("with no home, or one with no position, there is nothing to measure from", () => {
  assert.equal(nearbyIds(all, null, []), null);
  assert.equal(nearbyIds(all, "elsewhere", ["davos"]), null);
});
