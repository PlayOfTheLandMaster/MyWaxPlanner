// The weekly Android check: signs the test account in on an emulated Pixel 7
// (Chrome) at the live site and opens every main screen, looking for what
// broke there before: sideways scrolling, tap targets under 44 px, missing
// headings, server errors and script errors. Since 8 December 2026 it does
// the same in an iPad-sized Chrome window (the owner's device; Chromium here,
// not Apple's engine, so it catches layout, not WebKit quirks), and walks the
// planner to a plan: Apply, the skis screen, RECOMMEND. That saves nothing:
// a plan is saved only by Use this plan. It reads only; nothing is saved.
//
//   node scripts/android-check.mjs <password-file> <output-folder>
//
// The test account (android-test@mywaxplanner.test) is empty and its password
// is scrambled between runs: the run sets a fresh one first and scrambles it
// after (see the weekly scheduled task). Playwright is preinstalled in the
// coding environment; the live site must be on its allowed hosts.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Through require, which finds the coding environment's preinstalled Playwright
// from any folder; an import would look only in this project's node_modules.
const { chromium, devices } = createRequire(import.meta.url)("playwright");

const [pwFile, out = "android-check"] = process.argv.slice(2);
const base = "https://www.mywaxplanner.com";
const SCREENS = [
  ["today", "/"],
  ["sessions", "/plan"],
  ["plan-start", "/plan/start"],
  ["record", "/history/new?record=1"],
  ["carry", "/carry"],
  ["history", "/history"],
  ["wax-box", "/wax-box"],
  ["wax-add", "/wax-box/add"],
  ["learn-notes", "/learn"],
  ["learn-videos", "/learn?tab=videos"],
  ["learn-glossary", "/learn?tab=glossary"],
  ["note-new", "/learn/notes/new"],
  ["how-to", "/learn/how-to"],
  ["wax-tools", "/wax-box/tools"],
  ["wax-skis", "/wax-box/skis"],
  ["account", "/account"],
  ["preferences", "/account/preferences"],
  ["team", "/team"],
  ["organizations", "/account/organizations"],
  ["organization-new", "/account/organizations/new"],
  ["trips", "/trips"],
  ["trip-new", "/trips/new"],
  ["password", "/account/password"],
  ["venues", "/venues"],
  ["venue-new", "/venues/new"],
];

mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const problems = [];
const report = {};
// The Pixel 7 as before, then the iPad the owner uses (its size in Chrome).
const DEVICES = [
  ["pixel", "Pixel 7", devices["Pixel 7"]],
  ["ipad", "iPad", devices["iPad Pro 11"]],
];
let measured = 0;

for (const [tag, label, device] of DEVICES) {
  // A device's defaultBrowserType (WebKit for the iPad) is ignored here: this is Chromium.
  const ctx = await browser.newContext({ ...device });
  const page = await ctx.newPage();
  let screen = "login";
  const say = (msg) => problems.push(`${label} ${msg}`);
  page.on("pageerror", (e) => say(`${screen}: script error: ${e.message.slice(0, 200)}`));
  page.on("response", (r) => {
    if (r.status() >= 500 && r.url().startsWith(base)) say(`${screen}: server error ${r.status()} on ${new URL(r.url()).pathname}`);
  });

  await page.goto(`${base}/login`, { waitUntil: "networkidle" });
  await page.fill("input[name=email]", "android-test@mywaxplanner.test");
  await page.fill("input[name=password]", readFileSync(pwFile, "utf8").trim());
  await Promise.all([page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30000 }).catch(() => {}), page.click("button[type=submit]")]);
  if (new URL(page.url()).pathname.startsWith("/login")) {
    say("login: could not sign the test account in");
    await page.screenshot({ path: join(out, `${tag}-login.png`) });
    await ctx.close();
    continue;
  }

  const measure = async (name) => {
    screen = name;
    await page.waitForTimeout(800);
  const m = await page.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const visible = (el) => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && !el.closest(".sr-only,[hidden]") && !inClosedFold(el);
      };
      // Chrome still gives a size to what is inside a closed <details>, but nobody can see or tap it
      // (its innerText is empty). It flagged the weather card's Open-Meteo credit as a blank 15 px link.
      function inClosedFold(el) {
        const d = el.closest("details:not([open])");
        return !!d && el.closest("summary")?.parentElement !== d;
      }
      // A link inside a sentence is read, not aimed at; standalone controls must be 44 px.
      const inSentence = (el) => el.tagName === "A" && el.parentElement && ["P", "LI", "SPAN"].includes(el.parentElement.tagName) && el.parentElement.innerText.trim() !== el.innerText.trim();
      const small = [...document.querySelectorAll("a, button, select, input:not([type=hidden]):not([type=radio]):not([type=checkbox]), summary")]
        .filter((el) => visible(el) && !inSentence(el) && el.getBoundingClientRect().height < 40)
        .map((el) => `${el.tagName.toLowerCase()} "${(el.innerText || el.getAttribute("aria-label") || el.name || "").trim().slice(0, 40)}" ${Math.round(el.getBoundingClientRect().height)}px`);
      const wide = [...document.querySelectorAll("body *")]
        .filter((el) => visible(el) && el.getBoundingClientRect().right > vw + 1 && !el.closest("[style*=overflow],.overflow-x-auto"))
        .slice(0, 3)
        .map((el) => `${el.tagName.toLowerCase()} "${(el.innerText || "").trim().slice(0, 30)}"`);
      return { over: document.documentElement.scrollWidth - vw, small: [...new Set(small)].slice(0, 6), wide, h1: document.querySelector("h1")?.innerText ?? null };
    });
    report[`${tag}-${name}`] = { url: page.url(), ...m };
    measured++;
    if (m.over > 0) say(`${name}: the page scrolls sideways by ${m.over}px (${m.wide.join(", ")})`);
    if (m.small.length) say(`${name}: small tap targets: ${m.small.join("; ")}`);
    if (!m.h1) say(`${name}: no page heading (did it load?)`);
    await page.screenshot({ path: join(out, `${tag}-${name}.png`), fullPage: true });
  };

  for (const [name, path] of SCREENS) {
    screen = name;
    const ok = await page.goto(base + path, { waitUntil: "networkidle" }).then(
      () => true,
      (e) => (say(`${name}: did not load: ${e.message.slice(0, 120)}`), false),
    );
    if (ok) await measure(name);
  }

  // The planner, as far as the plan: Today's conditions, Apply, the skis
  // screen, Skate (the test account has no skis), Recreational, any glide
  // wax, RECOMMEND. Nothing is saved on the way.
  screen = "plan";
  try {
    await page.goto(base + "/plan/start", { waitUntil: "networkidle" });
    const apply = page.getByRole("button", { name: /Apply the above/ });
    if (await apply.count()) await apply.first().click();
    await page.waitForSelector("select[name=family]", { timeout: 30000 });
    await measure("plan-skis");
    const skate = page.locator("label:has(input[name=technique][value=skate])");
    if (await skate.count()) await skate.click();
    await page.locator("label:has(input[name=mode][value=recreational])").click();
    await page.selectOption("select[name=family]", "any");
    await page.getByRole("button", { name: "RECOMMEND" }).click();
    await page.waitForSelector("#rec", { timeout: 60000 });
    await measure("plan");
  } catch (e) {
    say(`planner: could not get from Plan a wax session to a plan (${e.message.split("\n")[0].slice(0, 120)})`);
    await page.screenshot({ path: join(out, `${tag}-plan-failed.png`), fullPage: true });
  }
  await ctx.close();
}
await browser.close();
writeFileSync(join(out, "report.json"), JSON.stringify({ when: new Date().toISOString(), problems, screens: report }, null, 1));
console.log(problems.length ? `PROBLEMS (${problems.length}):\n- ${problems.join("\n- ")}` : `All ${measured} screens fine (Pixel 7 and iPad).`);
