import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { KINDS, PAGES, pageFor, pageName, readFeedback } from "./pages";
import { feedbackLinkOn, storedFeedbackLink } from "./link";

/** Every screen's address, with an id made up for each [id]. */
function screens(dir: string, path = ""): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.isDirectory()) return screens(join(dir, e.name), `${path}/${e.name.replace(/^\[.*\]$/, "3f0c")}`);
    return e.name === "page.tsx" ? [path || "/"] : [];
  });
}

test("every screen has its own form, except the admin's", () => {
  const all = screens(join(process.cwd(), "src/app/(app)"));
  assert.ok(all.length > 40);
  assert.deepEqual(all.filter((p) => pageFor(p)?.key === "other"), []);
  assert.deepEqual(all.filter((p) => pageFor(p) === null).sort(), ["/account/admin", "/account/admin/feedback", "/account/admin/payments", "/account/admin/sources", "/account/admin/sources/3f0c", "/account/admin/usage", "/account/waxes"]);
});

test("a fixed address is not taken for an id", () => {
  assert.equal(pageFor("/history/compare")?.key, "compare");
  assert.equal(pageFor("/history/abc")?.key, "session-record");
  assert.equal(pageFor("/plan/start")?.key, "plan-conditions");
  assert.equal(pageFor("/plan/abc")?.key, "plan");
  assert.equal(pageFor("/wax-box/skis")?.key, "skis");
  assert.equal(pageFor("/wax-box/abc")?.key, "wax");
  assert.equal(pageFor("/learn/add")?.key, "video");
});

test("keys are unique and the database accepts them and the kinds", () => {
  const sql = readFileSync(join(process.cwd(), "supabase/migrations/20261293000000_app_feedback.sql"), "utf8");
  assert.equal(new Set(PAGES.map((p) => p.key)).size, PAGES.length);
  for (const p of PAGES) {
    assert.match(p.key, /^[a-z-]{1,40}$/);
    for (const t of p.topics) assert.ok(t.length <= 60);
  }
  for (const k of KINDS) assert.ok(sql.includes(`'${k}'`));
  assert.equal(pageName("carry"), "Record a ski on previously waxed skis");
  assert.equal(pageName("gone"), "gone");
});

test("the form is read strictly", () => {
  const form = (o: Record<string, string>) => {
    const f = new FormData();
    for (const [k, v] of Object.entries(o)) f.set(k, v);
    return readFeedback(f);
  };
  assert.deepEqual(form({ page: "today", kind: "idea", about: "Weather", message: " More wind " }), {
    page: "today",
    kind: "idea",
    about: "Weather",
    message: "More wind",
  });
  // A topic from another page is dropped, not saved.
  assert.equal((form({ page: "today", kind: "idea", about: "The chart", message: "x" }) as { about: unknown }).about, null);
  assert.ok("error" in form({ page: "nope", kind: "idea", message: "x" }));
  assert.ok("error" in form({ page: "today", message: "x" }));
  assert.ok("error" in form({ page: "today", kind: "idea", message: "  " }));
  assert.ok("error" in form({ page: "today", kind: "idea", message: "x".repeat(2001) }));
});

test("no choice follows the default, and a choice is kept only when it differs", () => {
  assert.equal(feedbackLinkOn(null, true), true);
  assert.equal(feedbackLinkOn(null, false), false);
  assert.equal(feedbackLinkOn(false, true), false);
  assert.equal(feedbackLinkOn(true, false), true);
  assert.equal(storedFeedbackLink(true, true), null);
  assert.equal(storedFeedbackLink(false, true), false);
  assert.equal(storedFeedbackLink(true, false), true);
});
