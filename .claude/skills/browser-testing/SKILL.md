---
name: browser-testing
description: "How to run the app here signed in, the demo season, the test account, forecasts for a test, and the weekly Android check. Load before trying a change in a browser, taking a screenshot of a signed-in screen, or touching scripts/android-check.mjs or scripts/demo-season/."
---

# Testing in a browser

## Testing a change in a browser

- **To test a signed-in flow, use the local copy**, not only a rendered
  component. If Docker is down, start `dockerd`, then the stopped
  `supabase_*_mywaxplanner` containers (or `npx supabase start`); apply any
  newer migration files; `npm run build`; `npx next start -p 3100`; sign in
  as the demo season below. Open-Meteo is often busy (429) from here, so open the
  skis screen with a made-up draft (`encodeDraft`) and Record a wax job with
  a past `day`. Remove what a test added, and stop the containers after.
  If a new rule in `globals.css` does not show, the local build kept an old stylesheet (31 December 2026): delete
  `.next/cache/turbopack` and build again. The live site was not affected.
  To see a screen with no forecast, delete `.next/cache/fetch-cache` and start the app with `NODE_USE_ENV_PROXY=1` and
  `HTTPS_PROXY` and `https_proxy` both `http://127.0.0.1:9` (the lower-case one wins; and `NO_PROXY=127.0.0.1,localhost`, for the database): otherwise it reads the stored forecast, or reaches the service directly.
  To see one with a forecast you choose, insert a made-up reply in the local `device_forecasts` for the test user
  (`isOpenMeteo` is its shape, `placeKey` its place, 14 `past_days`): it is read before the service is asked. Never go
  round this environment's proxy to get past a refusal.
- **The demo season is kept for the owner's promotional screenshots**
  (`scripts/demo-season/`, 19 December 2026): Sam T., `season@test.local`,
  four pairs, 20 shared waxes and about 80 rated days, loaded into the
  **local** database only by `load.sh`. Its seed is fixed, so a reload gives
  the same season. **Peter Lougheed (Pocaterra) is classic only** (the
  owner's word): no skate day may go there. **On the live site it is only
  in the owner's demonstration account** (the owner's request of 20
  December 2026; its address is kept out of the repository: ask the owner,
  or find the account holding about 85 rated jobs and four pairs), loaded by `live.sql`, which
  builds the same season inside the database and refuses an account that
  already has skis or wax jobs. Never load it into anyone else's account.

- **Claude Code has a browser of its own: the Playwright MCP server** in
  `.mcp.json`, started by `scripts/playwright-mcp.sh` (pinned version,
  headless on the preinstalled Chromium in a cloud session, a phone-sized
  390×844 window, a clean profile every time). Use its tools to open a page,
  tap through a flow and take a screenshot, rather than writing a one-off
  Playwright script. It is a way of looking, not a test suite: nothing it does
  runs again on the next change. Its captures go to `.playwright-mcp/`, which
  is ignored.
- **The Vercel preview is behind Vercel's own sign-in**, so a browser run from
  the coding session cannot open it (it redirects to vercel.com). Test on the
  live site, www.mywaxplanner.com (on this environment's allowed hosts),
  before merge only what is already live; otherwise the owner tests the
  preview on the iPad.
- **The test account can sign in for a test**: set a one-time bcrypt hash as
  the weekly check does, and scramble it again afterwards, every time. Its
  profile now has a home venue (Canmore Nordic Centre) and a snow check, so
  Record a wax job opens for it; it still holds no sessions, skis or waxes.
- **Chromium here is not Apple's engine.** Chrome on iPad is WebKit, and
  pull-downs, the keyboard and fixed bars behave differently there; what
  works in an emulated iPad can still fail on the owner's. For a React
  question, a two-component page bundled with the project's own React (its
  `esbuild`) and opened from a file in Chromium settles it in a minute.
- **A chart or layout change: render it before pushing.** `renderToStaticMarkup`
  of the component with sample data, the built CSS from `.next/static`, and a
  screenshot in light and dark mode.

## The weekly Android check

`scripts/android-check.mjs` signs the test account in on an emulated Pixel 7,
then again in an iPad-sized Chrome window (8 December: the owner's device;
Chromium's engine, not Apple's, so it catches layout and not WebKit quirks),
at the live site, and opens every main screen (sideways scroll, tap targets
under 44 px, headings, server and script errors). It also walks the planner
to a plan (Apply, the skis screen, Skate, RECOMMEND), which saves nothing;
the test account has no waxes, so a wax's own page is not reached. A scheduled task ("Weekly
Android check" in claude.ai's Scheduled list) runs it every Monday evening and
pushes a summary to the owner. Its schedule reads 18:41 America/Vancouver, yet
the server lists the next run at 17:41 PST: read `next_run_at` (get_trigger)
before telling the owner a time. It fetches the script from `main`
each time, so a change to it takes effect once merged.

- **The task needs the Supabase connector** attached in its own settings
  (Advanced settings → Connectors); a connector in this session does not carry
  over. Without it the run stops before signing in and says so.
- **What is inside a closed `<details>` is skipped.** Chrome still gives it a
  size (its `innerText` is empty), so the first run reported the weather
  card's Open-Meteo credit as a blank 15 px link on Today and the planner.
  The fold's own summary row is still measured.
- The test account, `android-test@mywaxplanner.test`, is empty and kept on
  purpose (the owner agreed). Its password is **scrambled between runs**: a
  run sets a fresh random bcrypt hash with an `update auth.users`, signs in,
  then scrambles it again. No password is stored anywhere. Deleting needs a
  Supabase confirmation nobody is there to give, which is why the account is
  reused rather than made and deleted each week.
- The check reads only. Add a screen to `SCREENS` when one is added to the app.
  Its last line, "All N screens fine (Pixel 7 and iPad).", counts both
  devices: 21 screens each on 8 December; Team was added on 13 December.
