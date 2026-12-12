import { test } from "node:test";
import assert from "node:assert/strict";
import { readStravaLink } from "./strava";

test("an empty box is no link, so clearing it removes one", () => {
  assert.deepEqual(readStravaLink(""), { link: null });
  assert.deepEqual(readStravaLink("   "), { link: null });
  assert.deepEqual(readStravaLink(null), { link: null });
});

test("the web address and the app's share link are kept", () => {
  assert.deepEqual(readStravaLink("https://www.strava.com/activities/12345678901"), { link: "https://www.strava.com/activities/12345678901" });
  assert.deepEqual(readStravaLink(" https://strava.app.link/AbC123xyz "), { link: "https://strava.app.link/AbC123xyz" });
  assert.deepEqual(readStravaLink("https://strava.com/activities/1?share_sig=Q1"), { link: "https://strava.com/activities/1?share_sig=Q1" });
});

test("the sentence Strava's share sheet adds around the link is dropped", () => {
  assert.deepEqual(readStravaLink("Check out my activity on Strava: https://strava.app.link/AbC123xyz"), {
    link: "https://strava.app.link/AbC123xyz",
  });
});

test("http and capitals become plain https, and a link typed without https is read", () => {
  assert.deepEqual(readStravaLink("http://WWW.Strava.com/activities/42"), { link: "https://www.strava.com/activities/42" });
  assert.deepEqual(readStravaLink("www.strava.com/activities/42"), { link: "https://www.strava.com/activities/42" });
});

test("anything not Strava's is refused", () => {
  for (const bad of [
    "https://evil.example/activities/1",
    "https://strava.com.evil.example/activities/1",
    "https://evilstrava.com/activities/1",
    "javascript:alert(1)",
    "https://user:pw@www.strava.com/activities/1",
    "https://www.strava.com:8443/activities/1",
    "my ski today",
  ]) {
    assert.ok(readStravaLink(bad).error, bad);
  }
});

test("Strava's home page is not an activity", () => {
  assert.ok(readStravaLink("https://www.strava.com/").error);
});

test("a link longer than any real one is refused", () => {
  assert.ok(readStravaLink(`https://www.strava.com/activities/1?x=${"a".repeat(600)}`).error);
});
