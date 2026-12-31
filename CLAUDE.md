# CLAUDE.md

Guidance for Claude Code working in this repository. It records *why*, not
*what*: the README describes the features and the setup, and the code says
what it does. Add something here only when the code alone would mislead.
`CHANGELOG.md` (started 12 December 2026) is what changed and why, newest
first: add a line there with each change the owner will notice.

@AGENTS.md

## The owner

The owner is not a programmer, works on an iPad in **Chrome**, and has no
terminal. Steps you give them name the application first ("**Supabase:** open
SQL Editor…"), never ask them to paste a key or secret into the chat, and
test plans happen on the Vercel preview of the pull request.

The working rhythm:

- change, then `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`;
- commit, push to the work branch, and open a pull request;
- the owner tests the preview, and merges only on their "Merge it";
- after a merge, `git pull origin main` into the work branch and push it.

## The frontend-design skill

`.claude/skills/frontend-design/` is Anthropic's skill, copied unchanged from
`anthropics/claude-plugins-official` (commit 669039194fe2; the `claude-code`
repository no longer holds it) at the owner's request. **The owner's rules in
this file win over it.** It calls some of this app's deliberate choices
generic: the "← Today" back links, lines joined with " · " (a session card's
technique · pair line), the same rounded card throughout. Those stay. Use it for
a new screen's look, not to restyle existing ones unasked. To update it, copy
the new version over both files and note the commit here.

**The redesign the owner chose with it** (December 2026, three steps; step 3,
fewer boxes, done on Today, Sessions, History, Wax box and Learn):

- **One bold element: Today's temperature**, large, over the wax-tin band
  (`WeatherFold`, `lib/weather/tin.ts`). The `--tin-*` colours are for
  temperatures and wax types only, never decoration. The band's bounds are a
  spread across makers, not one maker's; the suggestions never read it.
  **Its order is the owner's: green, blue, violet, yellow, red**, coldest to
  warmest (`TINS`; yellow 0 to +3 °C, red +3 and warmer). It shipped with red
  before yellow and the owner corrected it on 7 December. The how-to guide
  names the order, in the app and the shareable copy; change all three
  together.
- **It stays on a solid card.** The mock-up drew it open on the page, but no
  text may sit on the background photo, so the card stayed.
- **Headings and big numbers are Barlow** (`layout.tsx`,
  `next/font/local`, two committed Latin files in `app/fonts`); body text is
  the system font. A base rule in `globals.css` gives every `h1` and `h2` the
  face, and an `h2` with no size of its own is `text-lg`, as the face
  reads a size smaller. Use `font-display` for a number meant to stand out.
  Only its two bold weights (600, 700) are committed, so `font-normal` inside a
  heading still draws bold: add `font-sans` too (Today's wax's location).
  Never `next/font/google`: it downloads while the build runs. The files are
  served from `/_next/static`, which `proxy.ts` skips, so the sign-in page gets
  the face too; a font put in `public/` would be sent to /login instead
  (the matcher skips images, not fonts).
- **A button that waits is tile with dark text** (Today's Start a new wax
  session and Record a wax job before the conditions are in), not a faded
  blue that cannot be read. It was muted grey text until 7 December, which
  the owner found too faint; the reason line under it is dark too. The grey
  tile alone says it is not ready. It has the accent outline of the buttons
  below it (the owner's request, 7 December): a plain grey block did not read
  as a button. Other faded buttons elsewhere are untouched.
- **A list is one panel, a row each, not a stack of cards** (`panel` in
  `components/fold.ts`: a border, a larger corner and a line between rows).
  A new list uses it too. Rows inside carry no border or corner of their own;
  a row that needs to stand out is tinted instead (the Sessions tab keeps its
  blue and green as a tint and a 4 px left edge; a wax just added is
  `bg-active`, where its card was outlined). On Today, the weather row sits
  under Location, so `WeatherFold` takes `venue={false}` there and does not
  repeat the name; the planner keeps it. Account, Tools, the Glossary and
  Running low already listed rows inside one card and were left alone;
  joining Account's Venues and Sign out rows would have moved Invitations.
- **Barlow at full width, not Semi Condensed.** The narrow cut shipped first
  and the owner found the headings squished; they picked full-width Barlow
  from a sheet of five (Overpass, Atkinson Hyperlegible, Bitter and the
  system font were the others). Show the owner a picture of options before
  changing a face again.

## UI Rules

Every new screen follows these, from the UX plan's Phase 2 (`ux/PLAN.md`, 13
December 2026). Who the app is for: a skier or a wax tech in the cold, often
with gloves, in snow glare, on a weak signal, one hand on the phone.

- **No component library** (the owner's call, 13 December: shadcn/ui was
  offered and turned down as a rewrite of the redesign). The shared looks are
  named class strings in `src/components/ui.ts`:
  - `btn` (or `btnLink`) for a form's or a card's action;
  - `mainBtn` for a screen's one big action;
  - `btnSecondary` (or `btnSecondaryLink`) for the action beside it;
  - `textBox` for a text box or pull-down;
  - `stickyBar` for a long form's Save;
  - `pageMain` for a screen's `<main>`.

  Use a name rather than copying its classes, and add only layout classes
  beside it (`${btn} w-full`). Components that act are in `components/`:
  `SubmitButton` (any submit that waits), `ConfirmDelete`, `PasswordInput`,
  `SkierAvatar`, `ThumbImg`, `Row` (one tappable row of a panel). Lists and folds are `panel`, `fold` and
  `foldHead` in `components/fold.ts`.
- **Colours are tokens** in `globals.css`, each with a light and a dark value
  (the app follows the device's setting). A hardcoded colour is a bug, except
  white behind a maker's or a club's logo and a QR code. Grey text is `muted`
  (7.6:1 on white, for glare); a field's outline is `--field-line`, set for
  every field in `globals.css`; lines between rows are `line`. A pull-down that must
  be answered before Save takes `data-todo`, an orange edge (`--todo`). The tin colours
  are for temperatures and wax types only.
- **Type:** Barlow (`font-display`) for headings and numbers meant to stand
  out; the system font for the rest. Sizes are Tailwind's (`text-sm` to
  `text-6xl`), with no pixel sizes.
- **Spacing:** Tailwind's 4 px scale. A page is one column, `pageMain`
  (`max-w-xl`, 16 px sides, cards 20 px apart); rows inside a panel use `px-4`. Only charts and grids break out to the full width
  (the `left-1/2 … -translate-x-1/2` wrapper, with its `lg:` width beside the
  side menu).
- **Navigation:** the six tabs (Today, Sessions, History, Wax box, Team, Learn) are
  the bottom bar on a phone and an upright iPad, and a menu down the left
  from `lg` (1024 px), which adds Account. Anything fixed to the bottom sits
  above the tab bar on a phone and moves down to the edge at `lg` (see
  `stickyBar`, `UpdateBar`). Every screen has its own back link, because the
  installed app has no browser back button.
- **Mobile patterns:** no pop-ups. Optional parts fold in place
  (`<details>`), and a choice that needs confirming swaps in place
  (`ConfirmDelete`). The main action of a long form sits in the `stickyBar`.
  There is no pull-to-refresh: the installed app has none on iOS, and
  `UpdateBar` covers a new version.
- **Touch:** every tap target is at least 44 px (`min-h-11`), and every
  pressable thing has an `active:` state, because a touchscreen has no hover.
  Text boxes and pull-downs are 40 px (the owner's choice).
- **A new screen needs its own feedback questions**: a line in
  `lib/app-feedback/pages.ts` (a test names any screen without one).
- **Check it:** render a new screen at 390 px and 1440 px, light and dark,
  before pushing (Testing a change in a browser, below).

## Commands

```bash
npm run dev          # http://localhost:3000
npm run lint
npm run typecheck    # next typegen && tsc --noEmit — typegen first, or PageProps is missing
npm test             # node:test over src/**/*.test.ts — pure logic only, no database
npm run build
npm run seed         # optional shared catalogue from data/*.csv
```

`supabase/tests/rls_check.sql` is the privacy check: two made-up users, every
rule proved both ways (allowed *and* refused), all rolled back at the end. Run
it against a **local** database only, never the live project.

There is no Prettier config. The code is wrapped at about 140 columns; running
Prettier's default (80) over an existing file rewraps all of it and buries the
real change, so format only new files, with `--print-width 140`. Even at 140
it rewraps the lines in an existing file that already run long, so never run
it on an existing file.

## Next.js 16 here

- `cacheComponents: true` is on, so anything that reads the request
  (`searchParams`, cookies, the signed-in user, the database) must sit inside a
  `<Suspense>`. A page is a thin shell; the async part is a child component.
- Two pieces that must appear together share **one** boundary. The Session
  tab's planned-sessions list once loaded a moment after the card beside it and
  pushed it down the page.
- `PageProps<"/route">` and `RouteContext` are generated types. `refresh()` from
  `next/cache` re-renders the current page after a server action that stays put.
- A server action bound with arguments keeps the form's `FormData` as the last
  one, so bind *every* argument (`deleteSki.bind(null, id, "edit")`). Binding
  one of two optional arguments passes `FormData` in as the second.

## Security model: RLS is the enforcement layer

Every table has Row Level Security, and every user's data is theirs alone.
App-level checks are a second line, never the only one. The app uses only the
RLS-bound Supabase clients; `createServiceClient()` is used only to record what
Stripe reports (Payments, below).

- **Sign-up is by invitation, enforced on `auth.users`.** The trigger
  `require_signup_invite` refuses any address not in `signup_invites`. It is in
  the database, not the sign-up form, because the public key ships in the
  browser bundle and anyone can call Supabase's sign-up directly. A fresh
  project therefore refuses its own first sign-up until an address is inserted
  by hand (README, Set up).
  **Nothing emails an invitation**: adding an address only allows it, and the
  admin sends the link (Copy link on Admin → Invitations, `SIGN_UP_LINK`).
  That link must keep the `www`: on 6 December 2026 mywaxplanner.com had no
  DNS record, and a friend who typed it without `www` got "server can't be
  found". The fix is the owner's, in Vercel → Settings → Domains.
  **The sign-up screen names the confirmation email's sender**
  (`noreply@mywaxplanner.com`, sent through Resend: README, Deploying) and
  says to look in spam. If the SMTP settings in Supabase change, change that
  line in `login/check-email.tsx` with them (and the reset one in
  `login/actions.ts`). Once the email has gone that card **replaces the form**
  (the owner's point, 29 December 2026): a live Create account read as not done. An uninvited address has its own
  message (`NOT_INVITED`); the workflow review once said otherwise, wrongly.
- **A signed-out visitor is sent to /login by `proxy.ts`, before anything
  renders** (the owner's request). The `(app)` layout's own check is not
  enough on its own: Next renders a layout and its page side by side, so the
  pages had already started loading the skier list and profile.
  `loadSkierContext` checks for a user too, before asking for either. Only
  the paths in `lib/auth/public-paths.ts` are open (`isPublicPath`); a new public page must be
  added there, or signed-out visitors are sent away from it.
- **Admins are rows in `app_admins`**, which only the service role can change.
  What they can do is on Account → Admin (Product rules, below). Being an
  admin does not open anyone's data: no policy lets one read another
  account's skis, waxes or sessions, only counts (`admin_usage()`).
- **Every new table needs explicit `grant`s** as well as policies; without them
  PostgREST says "permission denied", which no policy explains.
- **Add a case to `rls_check.sql`** for every new table: an allow and a deny.
- **A delete or update that RLS refuses is not an error**: PostgREST answers
  204 and touches no rows. The admin's Delete on a shared venue "did nothing"
  for that reason. Where a refusal is possible, add `.select("id")` and check
  that a row came back (`removeVenue`).

- **A read stops at 1,000 rows and says nothing.** The shared wax list passed
  that on 11 December 2026 and nearly 200 waxes went missing from the search,
  Wax details and what to buy, until 29 December. A read that can grow past
  it goes through `allRows` (`lib/supabase/all-rows.ts`), ordered by `id`.
- **Hosted Supabase grants anon and signed-in users everything on a new
  table.** It happened twice for anon (`20261201000000`, then
  `20261244000000` for signup_invites and device_forecasts), and the
  signed-in half was missed until 22 December 2026. RLS kept the rows safe.
  A migration that creates a table starts its grants with
  `revoke all … from anon, authenticated`, then grants what the app uses
  (copy `20261293000000_app_feedback.sql`).
- **Browser security headers live in `next.config.ts`** (`headers()`): no
  framing, nosniff, a referrer policy, HSTS, and a CSP limited to
  `frame-ancestors`, `base-uri`, `form-action` and `object-src`. Scripts are
  not restricted yet: Next's inline scripts would need a per-request nonce.
  `form-action 'self'` means no form may post to another site.
- **Account ends with About this app**: the tech stack and security summary
  PDFs (`public/docs/`, behind sign-in through `proxy.ts`), the owner's
  request. Their sources are `docs-src/*.html`, printed with the preinstalled
  Chromium (`page.pdf`). A new edition gets a new filename (`public/` is not
  fingerprinted) and the links on Account change with it. Rewrite the
  security summary after a later audit; it states what was true on its date.
  The 10 December edition (`security-summary-2026-12-10.pdf`, after Part 3)
  re-checked the schema with organizations, trips, staff and feedback links:
  31 tables, all with RLS, no table granted to anon, the logo bucket the
  one public one, and the three feedback functions the only ones anon may
  call. Its second edition (`security-summary-2026-12-10b.pdf`, the same
  day) adds the password rules and re-checked the same. The 8 December
  edition did the same after wax boxes and the settings. The 22 December
  edition (`security-summary-2026-12-22.pdf`) covers the tighter grants,
  `app_feedback` (a 32nd table) and `admin_usage()`, says what the admin can
  see, and that whoever manages the hosting could reach the data. Its review
  found signed-in users still held TRUNCATE (which RLS does not stop),
  REFERENCES and TRIGGER on 14 older tables; `20261295000000` revoked them,
  and `rls_check.sql` fails if any table keeps one. Each is printed by Chromium's
  `page.pdf({ preferCSSPageSize: true, printBackground: true })`, and a
  table that crosses a page keeps its heading row in `<thead>`.
- **Passwords: 10 characters and no leaked ones, set live by the owner**
  (10 December 2026, **Supabase:** Authentication → Sign In / Providers →
  Email; no tool here reads it, so it rests on the owner's word).
  `supabase/config.toml` says 6, but that is the local template. The app says
  the same 10 before Supabase does (`MIN_PASSWORD` in
  `lib/auth/new-password.ts`, at sign-up and Set a new password), and
  `passwordRefusal` turns Supabase's leaked-password refusal into plain words.
  Change the two together. Existing shorter passwords still sign in: Supabase
  checks the rules only when a password is set.

## Migrations

The owner cannot run the Supabase CLI. Migrations go live through the Supabase
MCP tools (`apply_migration`), and then two things are easy to forget:

- `apply_migration` records the migration under today's timestamp, not the file
  name's. Update `supabase_migrations.schema_migrations` to the file's version,
  or the order no longer matches `supabase/migrations/`.
- A statement the server wants confirmed (a `drop`, a `delete`, and also
  `alter table … add column` with a `create or replace function`, as the
  debris migration found) makes the MCP call time out. Give the owner the SQL
  to run in **Supabase → SQL Editor** instead (send the migration file), check
  the result, then record the version by hand.
- **Preview and live share one database.** Code that reads a new column fails
  on the preview the moment it is pushed if the migration is not live yet, and
  on the live app if that pull request is merged first. Apply the migration
  before pushing such code, or tell the owner not to merge until it is.
- The live `save_wax_session()` was applied without its comments, so its text
  never matches the migration file. Compare the logic (columns, statements),
  not a hash, before replacing it.

Run the security advisor (`get_advisors`) after any change to the schema.

## Product rules that are easy to break

- **Two ways in, two names, everywhere:** **Plan a wax session** (the app
  suggests) and **Record a wax job** (you enter the waxes). Today once said
  "Plan today's wax" while the Session tab said "Plan a wax", and the full form
  had three names. New entry points use these two names.
  The owner has since reworded what a guided waxer sees: Today's main button
  and the setup note say **Start a new wax session** (it was "Start a wax
  session" until 6 December), and the planner's heading
  **Plan a guided wax session**. Expert-facing words keep "Plan a wax
  session". Record a wax job offers no way to suggestions: it is for waxing
  already done. A guided waxer reaches it by **Record a missing wax job**, the
  last link on Today, below Start a new wax session and Record on
  previously waxed skis (the owner's wording and place; it was
  "Already waxed? Record a wax job", under the main button, and stays last).
  An expert's **What would the app suggest?** is likewise the last link on
  Today (the owner's call; it was under the main button).
  **Today's buttons never add the skier's name** (the owner's call; they
  read "Start a new wax session for Anna E." and the like until 6
  December): the "Waxing for" photo above them already says whose skis.
- **Every wax session starts on Today.** The planner is `/plan/start`, opened
  only from Today (Start a new wax session; What would the app suggest? for an
  expert). The **Sessions** tab (`/plan`, titled My Sessions) lists sessions
  under way and starts nothing: it once offered an expert a guided session,
  which the owner found a disconnect. Venues has no Forecast button. Today
  lists no sessions either (the owner's call): they are all on Sessions, and
  Record a wax job's Save goes there.
  **With Today's Skiing Conditions saved, the planner skips its first screen**
  (the owner's call: it only repeated Today's location, weather and snow).
  **And Start a new wax session waits for them** (the owner's call, as Record
  does: `recordBlocker`), greyed with the reason under it, so the first
  screen is never on the way in; an expert's What would the app suggest? is
  hidden until then, and so is a guided waxer's Record a missing wax job
  (the line under Start already says what comes first).
  Today's buttons (`PlanLink`) link straight to the skis screen with
  `draftFromWindow` (Today's check over the next four hours' forecast, `PLAN_HOURS`;
  the owner's call, 8 December: it was two, which made the low-to-high spread
  a degree or two). Today's weather card still shows the next two hours. A
  redirect on `/plan/start` was tried first and, on the owner's iPad, the
  screen still drew (the redirect came from inside a streamed Suspense
  boundary): build the link where the button is. "← Change conditions" on the
  skis screen opens `/plan/start` to adjust them. That screen's back link is a
  fixed "← Today", not the trail's `BackLink`: the trail made the two links
  point at each other, a loop the owner found.
- **A plan can be for a later day** (the owner's idea and choice, 19
  December 2026; `SkiDayChoice`, `lib/plan/ski-day.ts`, `/plan/ahead`):
  "When will you ski?" above Today's main button, guided and expert alike,
  offers Today, Tomorrow and Pick a day…, up to six
  days ahead (`AHEAD_DAYS`, as far as `forecast_days` 7 reaches). Today is the
  default and keeps Today's own button exactly as it was. A later day swaps in
  a button that opens `/plan/ahead`, a route handler (an HTTP redirect, not a
  redirect from a streamed page, which the iPad drew anyway; a relative
  `Location`, so it follows the address the browser used) that builds the
  draft from that day's forecast at 10:00 for `PLAN_HOURS` and opens the skis
  screen. Its snow is the forecast's estimate, so it never waits for Today's
  Skiing Conditions; with no forecast it opens `/plan/start` with the day
  filled in. The saved session's `occurred_at` is that day, so `stageOf`
  keeps it at Wax or Ski until then and asks for a rating after. The chips
  sit on a card: no text on the background photo. The button is a plain
  `<a>`: the client router does not follow a route handler's redirect as a
  page.
  **For an expert it sets every button under it** (`recordsOwn`, the owner's
  yes, 23 December 2026): it sat below Record a wax job, which looked as if it
  obeyed it. A later day leads with Record waxes for a later ski, with the
  app's suggestion for that day a link under it; Record a wax job and Record
  a ski on previously waxed skis show for Today only.
  **Its fourth chip, Not sure yet, is Wax for a future ski** (the owner's
  call, 19 December: the two read as one function, "simplicity is always
  best"): it swaps in Record waxes for a later ski, opening
  `/history/new?record=1&later=1`, and never waits. Today's own Wax for a
  future ski button was removed for it, so the chooser is drawn even with
  no venue (then only Today and Not sure yet). Do not bring back a second
  way in to it on Today.
- **History lists rated sessions only** (the owner's call): `historyQuery`
  filters `status = completed`, which only a rating sets (`statusFor`), so the
  spreadsheet follows. Under way or skied-not-rated is the Sessions tab's
  job; do not bring back a Status filter or an "In Progress" tag in History.
- **History is a chart, the Skis chart's way** (the owner's request,
  `lib/history/chart.ts`, `components/history/history-chart.tsx`): a row
  per session, eight columns to start (Date, Venue, Skis, Snow °C, Glide,
  Grip, the owner's six, and Strava and Pace, added at the owner's request
  on 12 December 2026), the rest under Columns, remembered on the account
  (`wax.historyChart…`). Date stays put while the rest scrolls; a heading
  sorts; a tap on a row opens the session. Both charts are `DataChart`
  (`components/data-chart.tsx`, column rules in `lib/chart/columns.ts`):
  change the shared part there, not in one chart. Rows have no X: a row in a
  table is too easy to hit, so delete is on the session's page.
  **Column choices live on the account** (`profiles.chart_prefs`,
  `20261290000000`, the owner's request of 22 December 2026; rules in
  `lib/chart/prefs.ts`, saved by `saveChartPref`): the installed app and
  Chrome on one iPad keep separate browser storage, so a choice kept only
  in localStorage showed in one and not the other. The device keeps a copy
  so the chart draws at once; the account's copy is seeded into it before
  the first client read (no flash), and wins. An account with none takes
  the device's once, so an earlier choice is not lost. A new chart's
  `storeKey` must be added to `CHART_KEYS`, or its choice is never saved.
  **Filter is a checklist**: ticks in one group mean any of them (`.in()`,
  brands `.overlaps()`), the groups all apply; Venue, Skis, Snow type and
  Brand used, the long groups, fold into a pull-down row that names what is ticked
  (`TickPulldown`, the owner's request of 22 December 2026): a
  `<details>`, not a `<select multiple>`, so several still mean any and
  the ticks stay in the GET form while folded; the snow range stays two
  number boxes; Period is one-choice, chosen only in the fold (the This
  season / Last 30 days / All time tabs were removed, the owner's call), and
  the fold's own row names the period in use. **Whose sessions is a row of photos
  above Filter**, as on the Skis tab (the owner's request): Everyone, the
  account holder, then each skier; none in the address means the skier
  picked on Today (the owner's call, 22 December 2026; it was Everyone
  from 12 to 22 December, and Today's skier before that). Wax box → Skis
  still starts on Everyone.
  It replaced the "Waxing for" banner and Filter's Whose skis, rides through
  Apply Filter and Clear as a hidden `skier`, and is not counted in
  Filter (n) (`activeCount` skips it). A ticked group sends
  one value each, so read the address with `getAll` (the export route once
  used `Object.fromEntries`, which keeps only the last).
  **No saved filters** (the owner's call): the screen and its actions are
  gone; the `saved_filters` table and its one row were left in place.
  **A phone held upright is asked to turn sideways** (`portrait:max-sm:`,
  CSS only, never on the iPad), which is why the manifest no longer locks
  the installed app to portrait (`orientation: "any"`).
- **Today names how many sessions wait for a rating, and lists none**
  (`RatingReminder`, `waitingForRating` in `lib/history/stage.ts`): one
  green line linking to My Sessions, for every skier the account waxes for.
  An unrated session otherwise waits there for ever, and suggestions learn
  only from ratings. It is a count, not a list: Today lists no sessions.
- **Today's "Waxing for" photo opens the skier picker in place** (the
  owner's request): a `<details>` keyed on the picked skier, as in
  `SkierBanner`, so it folds shut once a pick lands.
- **The skis screen arrives filled in from the skier's last session, and
  RECOMMEND still waits for every choice** (the owner's choice 1 B, 13
  December 2026, in the UX plan's Phase 3; until then nothing was
  pre-filled and "Same as last time" was a button). When the screen opens
  with nothing chosen, `lastChoice` (`lib/plan/last.ts`) supplies the last
  session's mode, glide wax type and wax box (technique too, for a skier with
  no pairs) for the skier the plan is for, and a line says so ("Filled in
  from last time").
  **Never the pair of skis** (the owner's call, 22 December 2026): the list
  starts on Select ski, from Today and after changing skier alike, and
  Technique is shown only when there is no pair to pick.
  Each choice can still be changed. With no last session the choices start
  empty, as before. RECOMMEND waits for: a pair of skis when the skier has any
  (Classic or Skate stands in only when there is no pair to pick, or for
  "Other"), the grip type for classic, Recreational or Race and the glide wax
  type. Account's usual mode (`default_mode`) does not pre-select it.
  `SkiFields` holds all of them and the button, disabled with "Choose … first."
  naming what is left; the page's `ready` is the second line.
  **Recreational or Race is a large two-way switch at the top** of the skis
  screen (the owner's choice 2 B), and RECOMMEND sits in the `stickyBar`.
  The glide wax type is kept on the saved plan (`recommendations.family`,
  `20261250000000`); plans from before have none, so that one is left to
  choose.
  **After RECOMMEND the choices fold into one line** above the results (ski
  or technique, grip, mode, glide wax), with Change to reopen them (the
  owner's call: the results were below the form, off the screen).
  **The plan leads with its answer** (`Answer`, `lib/recommend/headline.ts`):
  the glide wax and, on classic, the grip wax from the box, large, with the
  tin colour and one line on why, and "Why this wax, and other choices"
  folded under each. It only picks which of the plan's own picks to show
  first. The full plan follows unchanged. **Start waxing** (it was "Use this
  plan") saves it, sticky above the tab bar.
- **Log what I used** (`logPlan` in `plan/[id]/actions.ts`, `log-used.tsx`,
  the UX plan's 3.2) sits beside Start waxing, for waxing done without the
  steps: `?log=1` swaps the plan for one row a layer, each a pull-down of the
  box's waxes that suit it (the plan's pick first, "Didn't use this layer"
  last). Save goes through the same `saveCore` as Start waxing, swaps the
  layers picked, and sets `waxed_at` now, so the session opens on Ski. The
  recommendation is saved as the engine made it, so what was suggested and
  what was used both stay on record. A swapped wax must be a row of the
  skier's own box (read back under RLS before the save).
- **Today's Skiing Conditions has "Use these"** (`UseForecastButton`, the
  UX plan's 3.1): while nothing is saved, one tap saves the forecast's
  estimate through `saveSnowCheck`, sent as the estimate as well, so it is
  marked as not measured. Start a new wax session then stops waiting.
- **A session card names its technique and pair** (Sessions tab,
  `continue-list.tsx`; History's cards already did): a skier may ski classic
  in the morning and skate in the afternoon at one venue, and the two cards
  looked the same (the owner's point). A new list of sessions does the same.
- **Guided or expert** (`profiles.waxing_style`) is asked, never guessed from
  behaviour. Null means not chosen and behaves as guided. The pill on Today
  switches it in one tap (the owner's idea, 22 December 2026; it led to
  Account), with ⇄ to say so, and reads Guided mode or Expert mode; the
  choice's full name is **Expert Mode - I know what I'm doing**, their words.
- **Optional checklist steps never keep the checklist open.** `progress().todo`
  counts required steps only; the "x of y done" count shows every step.
- **Each pair of skis is rated on its own.** Copy to other skis makes one
  session per pair and never copies ratings, results or observed conditions.
- **A session's skis belong to its skier.** Forms list only that skier's pairs
  (`skisOf`), and the database fills `skier_id` from the pair.
- **Deleting a session removes only its observed conditions.** Forecast
  conditions and recommendations can be shared by copies.
- **Rating happens on one page, and Save is the last thing on it.** "I changed
  something" (a pull-down per layer) and "Different" (the snow questions) open
  inside the How did it go? card and are saved with the rating. The owner found
  a Save that led on to the full form confusing; do not route a rating through
  `/history/[id]/edit` again. Different also asks the air temperature and
  wind (the owner's request), prefilled from the forecast; humidity, new snow
  and sky are still copied from the forecast, and Edit this record has the
  full set.
  A finished rating always goes to Today (`afterRating`): the session is
  done, and reviewing it again is History's job. For the same reason the
  Rate stage shows no waxes, Glide Finish or forecast folds and no Copy to
  other skis (the owner's call): only the photos and How did it go?. The
  Ski stage drops the same three folds and Copy to other skis too (the
  owner's call); they show while waxing and once rated. When another
  session waits for a rating, the "Rating saved" note there offers **Rate the next one**
  (`nextToRate`; the review's item 15, the owner's choices): the rated
  session's day first, earliest first, then older days, everyone the
  account waxes for. `afterRating` carries the rated id for that.
  The card's last rating row is **Lasted**, 1 to 5 (the owner's call,
  review item 17); km and hours lasted stay on Edit this record.
  **Under Glide and under Grip, in the track or out of it** (the owner's
  request, `glide_track`/`grip_track`, `20261249000000`): optional, so a
  second tap clears the choice (`TrackChoice`; radios alone cannot be
  unpicked, checked in Chromium with the project's React). Grip is classic
  only. Shown on the session page, as History chart columns and in the
  spreadsheet; `save_wax_session()` does not know them, so Edit this record
  neither shows nor changes them. The suggestions read them (`trackBoost`, below).
- **The suggestions learn from five answers, not two** (review items 17
  and 18): glide and grip ratings (`historyBoost`), Lasted at half their
  weight (`durabilityBoost`), on a classic kick or cover layer the kick
  feel (`kickBoost`, slipped or iced marks down, good lifts), and in or out
  of the track (`trackBoost`, the owner's choice A, 8 December): the planner
  never asks where the skier will ski, so the technique stands in (classic
  in the track, skate out of it), at most 0.05, half of Lasted; grip on
  classic only. Do not add a "where will you ski" question to the skis
  screen without asking: that was option B, turned down. All look at
  snow within 3 °C of today and skip later days. Lasted at 2 or less also
  advises re-waxing on /carry (`rewaxAdvised`).
- **Track and sky are advice lines on the plan, never scoring** (review
  item 19, the owner's call: "advice lines" until they have been seen on
  real days). `conditionAdvice` in `lib/recommend/advice.ts`: a glazed
  track suggests a harder glide wax and, on waxable classic, klister; sun
  with the air from −5 to +2 °C suggests a grip wax about 1 °C warmer. The
  rules are common practice the owner agreed, not a maker's figures. To make
  them change picks, ask the owner first.
- **A later day on the same wax job is its own session** (the owner's idea,
  `carried_from` + `carry_day`, `carryOver`). Each day has its own conditions
  and rating, so History, Similar to today, Compare and the export need no
  change. The owner chose: on Today a **Record a ski on previously waxed skis** button (the owner's
  wording; it was "Record on previously waxed skis" until 29 December 2026; before
  that "Ski on skis already waxed", then "Record another ski on
  skis already waxed", then "Record on skis already waxed", then "Record on
  skis previously waxed" until 22 December 2026)
  to `/carry`, which lists the pairs waxed in the last 30 days (the owner's call, 22 December 2026; it was 10) of the
  skier picked on Today only (the owner's call; it once listed every
  skier's, grouped; the skier photos at the top are Today's own picker,
  `SkierPicker`, so a pick there changes Today's too and a squad of 15
  is four recent picks and a search: with the owner picked, Anna's skis
  were missing and the only way to her was a link back to Today; and
  the skied pairs' heading is **Previously waxed**, the owner's
  words of 22 December 2026 (it was "Waxed and already skied on"), not the name), to pick the pair (`carryGroups`; a pair with a session today not yet rated is left out, `busyToday`, or an unrated day 3 beside a rated day 2 offered "Day 4"; a pair rated earlier today is offered as **Today: second ski** (`again`, the owner's request of 22 December 2026), its own session numbered as the next day, while a past day still takes one session a pair; it replaced a link that
  guessed the latest wax job of the skier picked on Today, wrong with two
  pairs); and a button on a finished session; later days shown apart in Insights (`rated` and `usage` skip
  them, `holdUp` shows them); no limit, but re-waxing suggested past day 5 or
  at a rating of 2 or less. The suggestions' history (`recommend/load.ts`)
  skips them too: a tired third day must not count against a wax. They read
  `carry_day` through `wax_session_list`, which gained the two columns at its
  end (`20261242000000`; a view can only gain columns there).
  On a finished session the two ways on are worded by the one difference the
  owner found unclear, re-waxing or not: **Wax the same way again** (opens
  Record a wax job filled in; once, at the top) and **Skied on this wax
  again, not re-waxed** (hidden on a session from today), each with a line
  saying what happens.
- **A wax job needs its pair when the skier has one of that technique**
  (`pairMissing` in `lib/skis/owner.ts`, checked in `saveSession`): Record a
  wax job and Edit this record once saved with the Skis pull-down left on
  "Not set", so Anna's 4 December skate job (and the later days, which copy
  the pair) sat on no pair and was missing from the chart. "Not set" stays
  only for a skier with no pair of that kind. **The pull-down has an orange edge until a pair is chosen** (`data-todo`,
  `--todo`, the owner's request, 31 December 2026): orange, as red reads as a mistake. The form sends whose skis it
  lists (`ski_owner`); the planner has the same rule (RECOMMEND waits).
- **Wax box → Skis has a List | Chart switch** (the owner's request; List
  the default). "Last waxed" in the chart is the last root wax job with
  `waxed_at` or rated (`chart-load.ts`), never a later day (`carried_from`),
  which only adds to Days skied, the last ratings and Last pace (the
  latest pace entered on the job's days, the owner's request, 12 December
  2026): a later day is skiing
  on old wax, not waxing. The chart breaks out of the page's `max-w-xl`
  column to the screen's width and scrolls sideways, Skier and Ski sticky.
  A skin ski's Grip layer 1 always reads **Skin** (the owner's call),
  waxed or not; skin care and anything else on the grip zone follow it.
  **Columns are reordered in the Columns fold, by a grip on each row**
  (`readOrder`, `moveColumn`, saved as `wax.skiChartOrder`, on the account and the device as below),
  not by dragging the headings: the owner chose this over a press-and-hold on
  a heading, which already sorts on a tap and scrolls on a swipe. Skier and
  Ski stay first, as the sticky pair. The grip alone is `touch-action: none`,
  so the list still scrolls, and while dragging the rows move by CSS `order` only (moving the row in the page
  makes the browser drop the pointer, and the move is never saved); Reset puts back the first columns and the order.
- **A pair's length** (`skis.length_cm`, `20261247000000`, the owner's
  request) is optional whole centimetres, 50 to 250, checked by `readSki`
  and the table alike; a length typed in metres is refused, not guessed.
  The box keeps the number keypad (`inputMode="numeric"`): a length is
  never negative. It shows on the Skis list line and as a chart column.
- **A form that lists a skier's things is keyed on the skier.** A pick in the
  banner redraws the page but React keeps a client form's state, so the
  planner's skis screen went on showing the last skier's skis and wax type,
  and Record a wax job was built the same way (the owner's report, 22
  December 2026). The skis screen keys `SkiFields` on the skier and its
  banner's `returnTo` drops the old choices from the address; `SessionForm`
  is keyed on its draft's name, which holds the skier, so each keeps their
  own draft; History's filter form is keyed on its query, for Clear. A new
  screen with a picker and a form does the same.
- **Every ski field is saved with a capital first letter** (`capitalise`
  in `lib/skis/input.ts`, the owner's rule): name, maker, model, base,
  grind, flex and notes; the rest is kept as typed ("RCS" stays). It is done
  in `readSki`, so the full form and + Add a pair of skis both follow it.
- **Wax box → Skis has no "Waxing for" picker** (the owner's call: one
  place to choose the skier waxed for, Today). Its row of skier photos
  (Everyone, then each owner) only filters the list and chart, starting on
  Everyone (the owner's call; it was Today's skier), and never changes who is being waxed for.
- **Every Wax box group starts folded on every visit** (the owner's call,
  `BoxFold` in `wax-box/box-fold.tsx`), and opening one is not remembered.
  A group holding a wax just added always opens.
- **Fluorocarbon is a type, fluoro is a mark** (`20261252000000`, the
  owner's call): the Fluorocarbon type is for fluoro glide waxes and is in
  the recreational temperature rule only, as race plans refuse any fluoro
  wax. Powders stay Powder, with their fluoro mark. A new wax's Fluoro
  starts on Don't know, never Fluoro-free, which race plans trust; choosing
  Fluorocarbon sets High. `FluoroBadge` shows the mark in the box and on
  the plan, nothing for Don't know.
  **Does not apply** (`not_applicable`, `20261261000000`, the owner's
  request) is for cleaners, removers and wipes: Wax details does not count
  it as missing, the suggestions and race plans treat it as fluoro-free
  (only Low and High are refused, only Don't know is flagged), and
  `wax_session_list` counts it as fluoro-free (`20261262000000`), so a
  cleaner no longer makes a wax job read as fluoro in History. A later
  migration may use the value only once `20261261000000` is live: an enum
  value cannot be used in the transaction that adds it.
- **Discontinued is a mark, never a filter** (`user_products.discontinued`,
  `20261251000000`, the owner's word and choices): a tick on a wax's page,
  unticked when added, on the box row so it works for shared and typed-in
  waxes. Suggestions still use the wax while there is some left; the box
  shows a grey line; the Shopping list keeps a low one with "find a
  replacement". It changes suggestions only as a tie-break (the owner's
  call, the enhancement batch's item 3): below a wax of the same score,
  labelled "Discontinued — use sparingly". Ask before going further.
  The one exception is the skier's own choice: **Hide discontinued waxes**
  on Your Preferences (below) leaves them out of suggestions. The box
  still lists them.
- **Three suggestion settings, saved on `profiles`** (`20261255000000`, the
  enhancement batch's item 5; `lib/recommend/settings.ts`): Hide
  discontinued waxes (off), Fluoro-free only (off) and Suggest waxes from
  brands I don't own (on). They change suggestions only, never the box,
  and are applied in `buildRecommendation` and `scoreProduct`, so a plan
  shown and the one saved agree. Fluoro-free only holds every plan to the
  race rule (fluoro refused, Don't know flagged). Brands off limits the
  waxes to buy to brands in the wax box, whatever box is picked. The plan
  names any setting away from its default under Recommended (it was Your plan), with Change.
  No grip setting (the owner's call).
- **Named wax boxes are subsets of the wax box, never a second box**
  (`wax_boxes`, `wax_box_items`, `20261254000000`, the enhancement batch's
  item 4): an item points at a `user_products` row, so amount, notes, photo
  and Discontinued stay on the one row. "All my waxes" is not a row: no box
  picked means every wax. With a box picked, a wax owned but outside it is
  not listed to buy (the skier has it, just not in that box).
  A box's name is unique whatever its capitals (`20261256000000`): "race
  box" beside "Race box" read as one box twice in the pull-down.
- **Best match means the whole session** (the enhancement batch, item 3):
  an air-rated wax is scored on the average, the low and the high of the
  session's air (`air_temp_min_c`/`air_temp_max_c`, the forecast window; four
  hours from Today's buttons and by default on the planner's first screen), equally. `inRange` still means the average
  alone and drives the shared-list shortfall; `coversDay` is both ends too
  and decides Best match against Close fit. With no low and high (old saved
  conditions) nothing changes. Saved plans from before have no `bestMatch`
  or `others`; the page falls back to `boxFits` and shows none.
- **Saving or deleting a pair returns to the list as it was left**
  (`BackField` in `ski-form.tsx` and the delete form, `safeBack` in
  `wax-box/skis/actions.ts`): the Skis page's skier filter lives only in the
  address (`?skier=`), so a fixed redirect to `/wax-box/skis` dropped it and
  showed Today's skier instead (the owner's report). List or Chart is a
  cookie and survived either way.
- **The session page follows the owner's chosen drawing** (10 December
  2026, the "Session page redesign" canvas, drawn with the My Wax Planner
  design system in their Claude account): the header names the stage
  (Waxing now, Out skiing, Skied) over a thin four-part progress line
  (`StageStrip`; green at Rate), and holds Marked done … Undo while rating;
  while waxing, the conditions under it as Today's temperature and tin band
  (`ConditionsFold`), the plan as one panel with each layer's tin colour
  (`tinForRange`, the middle of the wax's printed range, else its snow
  range; grey with neither), and Wax step by step open with a bar, the next
  step tinted and its How? open; I'm Done Waxing is sticky above the tab
  bar. Skiing shows Back from skiing? with I'm Done Skiing large, and one
  line per zone of what is on the skis (`OnTheSkis`). How did it go? is one
  card, a row per question, the picked answer filled with the accent and the
  rating words at 12 px; the Notes example is written under the box.
- **Record a wax job follows the owner's chosen drawing** (10 December
  2026, the "Record a wax job redesign" canvas): When did you ski? is
  Today / Yesterday / Earlier… (Earlier opens the day pull-down), under the
  skier banner; the weather card is Today's temperature over the tin band;
  Skis and technique and What went on the skis are panels with a heading
  above; a picked choice is filled with the accent; each layer is a
  `<details>` row with its wax's tin colour (`WaxOption.tin`), open while it
  has no wax, Edit to reopen; examples sit under the boxes, not in them;
  Glide Finish and Actual Conditions share one panel; Save is sticky above
  the tab bar. The same form is Edit this record, so it changed too.
- **Account and Your Preferences follow the owner's chosen drawing** (10
  December 2026, the "Account redesign" canvas): Account opens with a card
  of you (photo, name, email, Edit your details), then How you wax as two
  filled choices, Skiers as one panel of rows (+ Add a skier last; each row
  keeps a Skis link), Settings (with Admin last, for the admin), About this app
  as rows (How to use moved there) and Sign out. **Your Preferences is its
  own screen**, `/account/preferences`, grouped You / Skiing / Suggestions
  with the three settings as switches over real checkboxes and a sticky
  Save. Links that pointed at `/account#prefs` go there now.
- **The Glide Finish card starts folded** on every session page (the owner's call).
- **No wax-along** (the owner's call): the one-step-per-screen mode, with
  its timers, was removed; the **Wax · step by step** list is the way to
  wax, and **I'm Done Waxing** is the blue main button under it. Do not bring
  back a second way through the steps. `/session/[id]/wax` redirects to the
  session in `next.config.ts`, for old links.
- **The step-by-step Wax checklist shows only while waxing.** Once waxed, and
  on every later day on the same wax, it is gone (the owner's call).
- **A session under way: Waxed … Undo, then I'm Done Skiing, right under the header card,
  and Copy to other skis below the forecast fold** (the owner's layout;
  since 6 December the folds and Copy show only while waxing).
  Wax the same way again is not offered on a session under way, only once
  rated: the wax has not been skied yet, so there is nothing to repeat.
  A guided waxer gets no Edit this record on a session under way (the owner's
  call: the one full form read as expert mode); a rated session keeps it.
  A later day (`carry_day`) has no "Waxed … Undo" line: its `waxed_at` is
  set when the day is made, so it showed today's time for wax put on days ago.
- **A copy follows the original's waxing** (`copiesWaxed`, the owner's
  call): copied from a session under way that is already waxed, each copy is
  waxed too and opens on Ski; copied before waxing, or from a finished
  session, each starts at Wax. Before this a copy had no `waxed_at` and the
  clock (`stageOf`) moved it to Ski, so it looked waxed with nothing saying
  so. The Copy page's line names the real next step, in the owner's words.
- **Rating has one way in: the Rate stage.** A session page once also had
  "Back already? Rate it" (and "Already skied? Rate it" while waxing), a fold
  with the same rating form; the owner removed it as a repeat of I'm Done
  Skiing, which leads to How did it go?. Do not add a second way to rate.
- **A day skied can be recorded afterwards, up to 14 days back** (the
  owner's request, 9 December 2026; `lib/history/past-day.ts`,
  `/carry/day`, `recordPastDay`). Record a ski on previously waxed skis asks
  "When did you ski?" (Today, the default, as before); a past day lists the
  pairs as they were that day, and a card opens Skied on another day:
  morning or afternoon (10:00 or 14:00 at the venue, the owner's two),
  where, and that day's snow, which starts from Open-Meteo's own record of
  that hour. **No weather is fetched ahead or stored for it**: the owner
  first proposed fetching every venue twice a day and keeping two weeks,
  but Open-Meteo keeps the past itself (`past_days`, up to 92), and the
  scheduler here runs hours late. Today's Skiing Conditions are not needed
  for a past day. The session is marked done and opens on How did it go?.
  A wax job waxed for a future ski has the same, as Skied on another day
  under Skied today. Days are numbered in date order on insert too
  (`wax_sessions_number_carry`, `20261267000000`), so a late day takes its
  place. **Record a wax job has the same "When did you ski?"** (asked for
  next, 9 December): a past day (`?day=`, `?part=`) needs no Today's
  conditions, opens on that day's weather, keeps its own draft, and Save
  (`past=1`, and a date really before today) marks it waxed then and done,
  opening How did it go?. Its snow is the form's own Actual Conditions on
  the day. While Today's buttons are greyed, "Record a wax job from an
  earlier day" at the foot of Today is the way in.
- **Skied on this wax again checks the pair, not only the date**
  (`carryRefusal`, `lib/history/carry-check.ts`, on the button and in
  `carryOver`): refused once the pair was waxed afresh after that wax job, and
  when the pair already has a session today (the button then opens it). The
  owner made a "Day 2" of a 29 November wax on skis re-waxed on 4 December,
  beside that day's Day 3.
- **A pair picked on /carry can be undone** (`undoPick`, `undoable` in
  `lib/history/carry.ts`): a tap makes today's session at once, and the
  pair then had a session today and left the list, so the owner, going back
  after a change of mind, found it gone. It stays under **Picked today**
  with Open and Undo, and on the session it opens (`?saved=picked`) the
  ← Back arrow is the undo (the owner's call; it was a separate "Undo and
  pick again" button), both only while it is untouched (not done skiing, no
  photos).
  Undo deletes a later day and puts a future-ski wax job back to waiting.
  `carryOver` and `skiOnItToday` take where they were tapped (`"carry"` or
  `"session"`): bind both arguments.
- **An empty /carry says why.** When every pair waxed lately is left out
  only because it already has a session today, the page says so and links
  to Sessions: "No skis waxed in the last 10 days" made the owner think the
  fix had deleted their skis.
- **Later days are numbered without gaps.** The next day is the highest
  `carry_day` + 1, so deleting a middle day once left Day 1 then Day 3; the
  trigger `wax_sessions_renumber_carry` (`20261246000000`) renumbers a wax
  job's remaining days in date order after any delete.
- **Once waxed, the waxes are fixed** on the session page (no Change, past
  tense). Corrections after skiing go through I changed something.
- **Record a wax job folds what is optional** (the workflow review): When
  and where is one line while recording (open on Edit this record, and when
  "New venue…" is picked), Glide Finish folds unless it holds something.
  Folds are `<details>`, never a conditional: a folded field must still be in
  the form, or Save drops it and the draft loses it.
- **The plan says which temperature it matched on, and what to buy when
  nothing in the box covers today** (`lib/recommend/explain.ts`). Each pick
  carries `basis`, `t` and `inRange`; a temperature-chosen layer (`TEMP_CRITICAL`)
  whose box pick is out of range has `boxFits` false, and its `market` is
  then the shared waxes that cover today, shown open with "Have it? Add it to
  your box". Saved plans from before have none of these fields; nothing reads
  them from a saved plan.
- **Record a wax job's forecast is worked out on the server at Save**, for the
  date, time and venue saved, never taken from the page: the person may change
  any of them after the page opened. A recorded wax job counts as waxed.
  Its form has no How it went section: rating is the rating step, on the
  session's page after skiing. Edit this record (same form) keeps it.
  **Its card is "Weather at time of session" for a moment already past** and
  "Forecast for the session" for one to come (`weatherHeading`, the owner's
  call; it said "Forecast at time of session" for a wax job from last week).
  For a past hour Open-Meteo's figures are its own record, not a forecast
  made beforehand and not a station's reading. The session's page uses the
  same heading; the column keeps its name (`forecast_conditions_id`).
- **A wax's range is beside its name** wherever one is picked for a wax job (the owner's
  request, 29 December 2026; `rangeBeside`): the printed air range, else the snow range,
  which says "snow". In the pull-down itself and on the layer's row, as a phone cuts a long choice short.
- **A wax missing from the box is added from the layer** (+ Add a wax to the list under
  the layer's pull-down, `history/add-layer-wax.tsx`): catalogue search first,
  then a quick add by maker, name and type; it goes into the box and is
  selected. Typing a name for one job only is the last resort. Add a wax and
  this share `lib/wax-box/create.ts`, so one set of rules decides a new wax.
  The panel is not a `<form>`: it sits inside the wax job's form.
- **A shop's unfinished job is offered, never put back unasked** (the owner's point, 30 December 2026):
  one customer may bring two pairs in a day. `UnfinishedJobs` lists every one begun for that customer today,
  whatever Transaction number came with it; Wax another pair gets a draft name of its own.
- **One layer until somebody asks for another** (the owner's call, 29 December 2026): + Another glide
  layer shows only once the last glide layer has its wax, folds the finished ones, and a draft never
  brings back an added layer left empty (`withoutEmptyExtras`).
- **Leaving a wax job half done loses nothing.** The wax job form keeps an
  unsaved draft in the browser (`lib/history/draft.ts`): per device, for the
  day only, one per form (`record:`, `new:`, `edit:` names), cleared by Save
  and Cancel, restored with a "Start over" note. Nothing reaches the database
  before Save. Skis can be added from a link under the skis pull-down (+ Add a
  pair of skis, `components/add-ski-inline.tsx`) on the form and on plan step 2, for
  whoever the session is for. Drafts on the server were judged not worth it.
  A draft is restored only when it holds a started job (a wax, a finish step
  or typing: `worthRestoring`), and its note says it is not in My Sessions
  until Save: a stray tap once made every visit say "restored" while the
  Sessions tab was empty, and the owner was confused.
- **Wax for a future ski** is the owner's name for it, reached on Today by
  When will you ski? → Not sure yet (above; it was its own bordered button
  until 19 December, and before that a small "Record a wax job not skied
  yet" link). The Sessions tab still groups
  these as "Waxed, not skied on yet" (the owner's wording; it was "Waxed, not skied yet"), which says what state they are in. Its
  form has no Actual Conditions on the day (the owner's call), and Save
  drops any sent: those belong to the day it is skied.
- **A wax job can be recorded before it is skied** (`awaiting_ski`,
  `20261248000000`, the owner's request: skis waxed on 1 December for a day
  not known yet). While it is true, `occurred_at` and `waxed_at` are the
  waxing and there is no venue or forecast; `stageOf` keeps it at Ski however
  old, or the clock would have called it time to rate. **Skied today**
  (`skiOnItToday`; the owner's wording, it was "Skiing on it today") is the only way out: it waits for Today's Skiing
  Conditions, then sets now, Today's venue and its forecast, so the rating
  is matched to the snow the wax met, never the waxing day's. The Sessions
  tab drops one whose pair was waxed again later (`stillOnSkis`; only the
  latest wax is on the skis, the owner's call); it is not deleted.
  `save_wax_session()` does not know the column: Save sets it with an
  update afterwards, as it does `waxed_at`.
  **`/carry` lists these too** (the owner looked for their 1 December skin
  skis there and found only the skied pairs): "Today: day 1", and a tap is
  `skiOnItToday`, never `carryOver`, as it is the wax's first day. A skied
  wax job on a pair waxed for a future ski since is left off the list.
- **Record a wax job starts only once Today has a location and Today's Skiing
  Conditions for it, today** (`recordBlocker` in `lib/snow/check.ts`). Today
  shows its Record buttons greyed with the reason; the Record page itself
  refuses too, because a bookmark or the back button skips Today. "Wax the
  same way again" on a finished session opens the same page, so it waits as well.
  **Clear today's conditions** sets `profiles.snow_check` to null, so Record
  waits again until they are saved; wax jobs already saved keep their own
  copy. Today keys the form on `checked_at`, so Save and Clear remount it with
  what is now true, and Save folds the card from its action, not an effect.
- **A session's Strava activity is a link, never a connection** (the owner's
  call, 12 December 2026; `strava_url`, `20261280000000`). Strava's API was
  looked at first: since June 2026 registering an app needs a paid Strava
  subscription, a new app reaches one athlete (ten by asking), an app may
  show a person's data only to that person, and Strava's terms forbid its
  data in AI models. The owner already types km and hours lasted, so the
  link alone was chosen. `readStravaLink` and the table's check both allow
  only https on Strava's hosts, so the button cannot open another site; add a
  host to both together. Asked on the rating card and on a finished session
  (`StravaCard`), as the activity is often uploaded after rating.
  `save_wax_session()` does not know the column, so `saveSession` writes it
  (and pace) in its own update after the save, and only when the form had
  the box: Edit this record shows the Strava box and Pace under Notes (the
  owner's request), Record a wax job does not ask them. Both boxes are one
  shared component, `components/session/strava-fields.tsx`, so the rating
  card and Edit this record ask the same way; they are uncontrolled so the
  record form's draft can restore them. The link is kept out of the shared summary; the pace is in it (after the ratings, the owner's request), as it says nothing about the account. History's chart has a
  Strava column (`wax_session_list` gained `strava_url` at its end,
  `20261281000000`); its **View ↗** is a link inside a row that opens the
  session on a tap, which DataChart already allows (a tap on an `<a>` is not
  the row's). A device that saved its own column choice before this keeps
  that choice, so Strava shows there only once ticked under Columns. The
  spreadsheet download has it as its last column, "Strava link", after the
  skier's answers, so a sheet read by position still lines up.
- **Pace is typed, never calculated** (the owner's call, 12 December 2026;
  `pace_s_per_km`, `20261282000000`, `lib/history/pace.ts`). km ÷ hours is
  elapsed pace, and a skier stops, so it reads slower than the moving pace
  Strava shows; only a race would match. The rating card's Strava box shows
  Open in Strava as soon as `readStravaLink` accepts what is typed, and the
  Distance, Moving time and Pace boxes sit under it. Distance and time are
  `durability_km` / `durability_hours` (the owner's choice, not new columns),
  so the rating save now writes them, and the card prefills them, or a
  re-rating would blank values set in Edit this record. Pace is entered in
  min/km or km/h at the skier's choice and stored once, as seconds per km
  (60–3600, the table checks too); switching unit converts what is typed.
  Edit this record asks pace too (written beside `save_wax_session()`, as
  the link is). Insights has **Pace on each wax** (`paceOnWax`, the owner's
  request): average and fastest per wax over freshly waxed days, fastest
  first, with a line saying the course and effort matter too — pace is not
  a wax rating, and it is not fed to the suggestions. History's chart has Pace
  among its starting columns, after Strava (the owner's call, same day; it
  was under Columns at first) (`wax_session_list` gained `pace_s_per_km` at its end,
  `20261283000000`), shown as min/km and sorted on the seconds. The
  spreadsheet ends with Pace min/km and Pace km/h, after the Strava link,
  so a sheet read by position still lines up.
- **Waxes are matched on AIR temperature unless both snow sides are real**
  (the owner's call, `temperatureBasis` in `lib/recommend/engine.ts`). The
  app began by matching snow temperature only, but most skiers cannot measure
  the snow and every shared brand prints an air range: of 242 shared waxes
  one had a snow range, so suggestions were in effect temperature-blind. Now
  a wax is judged on snow only when the skier measured the snow
  (`SnowCheck.measured`: the temperature saved on Today differs from the
  estimate the card showed; the plan's `snow_temp_estimated` is false) and the
  wax has a snow range; otherwise on its printed air range against the
  forecast's air; a wax with only a snow range falls back to the estimated
  snow. The planner reads the mark, never compares with its own estimate:
  Today's estimate is for the next two hours and the plan's for its window,
  so a kept estimate could pass for a reading. Rules (layers and categories)
  and history matching still use the snow temperature, estimated or not.
  A snow range is optional everywhere; no screen may say a wax "won't be
  suggested" without one. The header comments of the earlier catalogue
  migrations (Swix, Toko and Rex, Vauhti, the Vauhti liquids) still say their
  waxes are "not recommended until" a snow range is added: true when written,
  history now. Leave applied migrations alone rather than editing them.
- **A wax can have two ranges: new snow and old snow** (`old_*` columns,
  `rangeFor` in `lib/wax-box/old-snow.ts`). Old snow is every snow type but
  falling and fresh_set, wet, dirty and man-made included (the owner's call).
  Anything that compares a wax's temperature goes through `temperatureBasis`
  (which uses `rangeFor` on both the snow and the air ranges), never
  `temp_min_c` directly. A shared catalogue wax cannot be edited, so its
  second range lives with the skier's own snow range (`user_snow_ranges`,
  old_* columns, the "Your snow range" card).
- **Iron temperatures come from the maker, or from the skier.** The shared
  catalogue holds only figures a maker prints (migration 20261218000000 says
  where each came from; a printed range is stored as its lower end). Where
  there is none, a skier enters their own (`user_snow_ranges.iron_temp_c`,
  "Your iron temperature"), which `applySnowRanges` uses only when the
  catalogue is blank. Never fill the catalogue from memory or a shop's page.
  The box is offered only for waxes that are ironed (`IRONED` in
  `wax-box/[id]/page.tsx`). A guide that gives a temperature per recipe or
  per snow condition (Vauhti's 2024–25 guide: UP Polar 150 or 180 °C) is not
  a per-wax figure; the catalogue keeps the cold end. The makers' sites
  (swixsport.com and www.swixsport.com, vauhti.fi and www.vauhti.fi, www.toko.ch,
  rexwax-usa.com, www.rexwax.cz, Skigo's www.skigo.se and shopen.skigo.se,
  Holmenkol's www.holmenkol.com, Star's www.starskiwax.com and Maplus's
  www.maplus.it) are
  on this coding environment's allowed hosts for checking a figure. A
  `user_snow_ranges` row may hold only an iron temperature (or only an
  old-snow range): the first table rule demanded a new-snow end and refused
  those saves until 20261219000000. On the wax job form a layer takes its
  wax's iron temperature (maker's, else the skier's own) when the wax is
  chosen or changed, replacing the old wax's figure but never a number typed
  by hand (`ironForWax`); it once kept whatever was there first.
- **"Wax jobs in conditions like today's" is History's Days similar to
  today** (the first choice in the Filter fold, `similarQuery`): snow within
  3 °C, the same snowball result, all seasons, best glide first. A separate
  page grouping such jobs by location was built and withdrawn at the owner's
  word (#102, closed): "the feature is already there". Extend this filter
  rather than adding a second way to ask the same question.
- **Adding to the shared catalogue is a migration, from the maker's own
  print.** A photo of the label counts (the five Vauhti liquids,
  `20261224000000`, where the site had no page). Skip rows that exist with
  `where not exists`, not `on conflict`: shared rows have `created_by` null,
  and a unique index treats nulls as different, so `on conflict` never fires.
  Copy the brand's `temperature_basis` (Vauhti, Swix, Toko, Rex, Skigo, HWK, Masterwax and Star are air),
  leaving the snow range empty for an air brand; its printed range is what
  suggestions use.
  **Maplus is the exception that fits the same columns** (`20261245000000`):
  its page says which temperature it prints, snow (TEMPERATURA NEVE) for its
  glide waxes and air (TEMPERATURA ARIA) for its Gripwax klisters and sticks.
  The brand stays 'air'; a glide wax's range goes in `temp_*` (its snow
  range) with `published_temp_*` empty, and a grip wax's in `published_temp_*`.
  Do the same for any later brand that labels a range as snow.
- **Snow types are the eight in `SNOW_TYPES`, fixed in code and in the
  database's check (`is_snow_type`), never a table** (the owner asked for a
  reference list on 8 December; this is it). Waxes, rules, Today's check and
  History's filter all use them, so a type added in one place would match
  nothing in the others. What each looks like is `SNOW_TYPE_HELP`, shown
  under every Snow type pull-down (`SnowTypeField`) and in the glossary.
  **Tagging a maker's wax, map its words onto the eight** and say so in the
  migration comment: "new", "falling" → falling, fresh_set; "fine", "old
  winter snow" → fine_grained; "old", "coarse", "granular", "transformed",
  "refrozen" → transformed; "icy", "hard", "glazed" → icy; "wet", "moist",
  "slush", "corn" → wet; "dirty", "pollen" → dirty; "artificial",
  "machine-made", "man-made" → man_made; "abrasive" alone → man_made only
  when the maker names artificial snow. Words that describe temperature
  ("cold snow", "mild conditions") are not a snow type.
  **"All snow types" is all eight ticked, not an empty list** (the owner's
  call, 8 December, on HWK A1 Allround; `20261260000000`): empty means
  nobody has said, and Wax details shows it as "Choose…" and "missing". The
  suggestions read all eight exactly like empty (`narrows` in
  `lib/catalogue/all-snow.ts`): no lift and no penalty, or an all-rounder
  would be "made for this snow type" every day and tie a specialist. The
  same holds for all three humidity bands. Wax details and Add a wax have an
  **All snow types** box that ticks or clears the eight; the wax's page and
  the sheet say "All snow types" rather than listing them. A maker's "all
  snow types, best for X" keeps X alone.
- **A chatbot's wax list is a to-do, never a source** (the owner tested
  ChatGPT on 8 December): its figures matched the catalogue where the
  catalogue had them, and it mixed air and snow ranges without saying which.
  Check each figure on the maker's page before a migration. Rode's site
  (rode.it, now on the allowed hosts) could not be read from here: its https
  certificate is its web host's (`*.one.com`) and it redirects to plain
  http, which the network refuses. The RX22 to RX62 glide waxes now have
  skiwax.ca's ranges (below) but still no iron temperature; a photo of the
  label would do.
- **skiwax.ca may fill gaps, never add waxes or overrule a maker** (the
  owner's rule, 8 December; `20261258000000`). A Canadian shop whose titles
  print a range ("(-8C/-20C)") and whose descriptions name snow types. It
  filled 23 missing ranges and the snow types of 33 waxes, each read by hand,
  every update guarded by "is null" or an empty list. Shop ranges that differ
  from a maker's (Toko Jet, HWK HX, Skigo FFR and others) were left alone.
  Its product feed is `skiwax.ca/products.json?limit=250&page=N`.
  **Guru is the one exception** (`20261279000000`, the owner's call, 12
  December 2026): it has no site of its own, so its 17 waxes came from
  skiwax.ca's Guru collection, with the text's range where the title differs.
- **Swix's product pages print a new-snow and an old-snow range** for hard
  grip waxes ("Temperature Low/High Transformed Snow (°C)" in the page's
  data); 14 were added as old printed ranges in the same migration. Its
  klisters give one range only.
- **Rex's ranges are on its importer's site, not its US one**
  (`20261259000000`): rexwax-usa.com prints none, www.rexwax.cz prints the
  range in each product's name, and the US SKUs are Rex's article numbers
  (115 is Blue), which is how they match. rexwax.com is not on the allowed
  hosts. **Maplus added ranges to its pages after 6 December**: the GM Block,
  GM Boost Solid, Speed and Xcelerate Pro lines printed none when the
  catalogue was built and do now. Its shop handles do not follow the names
  (Xcelerate Pro 1 is `/products/xcelerate-pro-3`): match a page by its title.
- **Admin → Sources is the record of where shared data comes from** (the
  owner's request, 29 December 2026; `external_sources`, `source_checks`,
  `20261298000000`, `lib/sources`): links, what we take, rules, notes for next
  time and every check. Admins only, by policy. Counts are worked out from
  `products` each time and never stored. A source is due from each 1 October
  (`isDue`), before the season. A shared maker with no source is named in red.
  **When shared data is added or refreshed, record it there**: a new source in
  the same migration, and a `source_checks` row for each one read.
- **The yearly catalogue refresh is a skill** (`.claude/skills/catalogue-refresh/`,
  the owner's request, 8 December 2026): where each maker prints its figures,
  how to read each site, the words-to-snow-types readings, and what to report.
  Update its maker table when a site changes, so next year starts from it.
  **It also covers finding new waxes and the makers' application steps**
  (the owner's second pass, 11 December 2026: 18 makers, the readers'
  brief kept beside the skill as `reader-brief.md`, and the owner's
  standing choices: no fluoro waxes, no alpine-only waxes, Nordic ranges
  where a maker prints one).
  **HWK is not Holmenkol**: its catalogue is from its own shop, skiwax.tirol.
- **A shared wax's picture is the admin's own photo, never the maker's**
  (the owner's decision: the makers' product photos are theirs). It lives in
  `catalogue-photos` as `<products.id>/<file>`; a skier's own photo
  (`user_products.photo_path`) always shows first. There is deliberately no
  admin update policy on `products`: `set_catalogue_photo()` (security
  definer) is the one way to set it, checking the admin, the wax being shared
  and the folder, so no other shared column can change by the same door. The
  advisor flags it as callable by signed-in users; that is intended, and the
  refusal for a non-admin is proved in `rls_check.sql`. Its migration was
  applied in two calls (column and bucket, then the function), the known
  timeout for both in one.
- **Admin is one page of links** (`/account/admin`, the owner's request, 22
  December 2026), opened from Account. Invitations and Wax details moved
  there from Account, so each has one place. A new admin-only thing gets a row
  there, except Picture for everyone, which stays on each wax's page only:
  its row could only open the wax box, and the owner took it off. The page's own check is a courtesy; the database's rules refuse.
- **Admin's counts come through one door, `admin_usage()`**
  (`20261294000000`, the owner's request), a security definer function that
  checks the admin itself. No admin read policy was added to anyone's tables:
  it returns counts, the account holder's name and email, and when they
  joined and last used the app, never what is in an account. Keep it so. The
  advisor flags it as callable by signed-in users: intended, it refuses
  them (`rls_check.sql`). A later day on the same wax is not counted as a wax
  job, and an archived organization is not counted.
- **Feedback on this page is last on every screen** (the same request;
  `components/feedback`, drawn by the `(app)` layout, on a solid card; the
  admin's own screens have none). The words are per page in
  `lib/app-feedback/pages.ts`: a new screen needs an entry, and a test names
  any without one. Its table is `app_feedback`; `feedback_requests` and
  `feedback_responses` are skiers' answers about their skis, another thing.
  Only an admin reads or deletes, so the insert must not `.select()`. The
  database fills in the sender. **On is the default for now, and may become
  off** (the owner's word): change `FEEDBACK_LINK_DEFAULT`, nothing else.
  Your Preferences stores null when the switch equals the default, so
  people who never chose follow the change.
- **A long table draws 50 rows, then Show 50 more** (the owner's choice, 30 December 2026, over a fold, a
  fold a month and pages; `useShowMore`, in `DataChart`, the wax sheet and Compare's picker, which draws a ticked session wherever it is). Every row is still on the page, so
  a sort covers them all. What must stay in reach goes above a table, not under it.
- **The Columns fold is one component** (`components/column-picker.tsx`), shared by
  `DataChart` and Admin → Wax details, whose cells are edited in place and so draws
  its own table (the owner's request, 29 December 2026). Its Wax column cannot be
  hidden: it is the row, and says "Saved". A heading there sorts once, when
  tapped, so a row being filled in stays under the finger.
- **A range with one end is said as "and colder" or "and warmer"** (`formatRange`):
  "up to −12 °C" left the owner asking up from what.
- **Admin → Wax details is the admin's spreadsheet** (`/account/waxes`,
  the enhancement batch's item 2): shared waxes, and a tab for the admin's own
  typed-in ones; four cells per row (iron, snow types, snow humidity, fluoro),
  saved as each changes, through `set_wax_details()` (`20261253000000`),
  which, like `set_catalogue_photo`, is the one door to those columns of a
  shared wax and changes nothing else (the advisor flags it as callable by
  signed-in users, as it does that one; intended, and the refusals are in
  `rls_check.sql`). "Only waxes with gaps" is fixed when the page
  opens, so a row being filled does not vanish. Brand, name, type and range
  are read-only there. "Ironed" is one rule (`isIroned` in
  `lib/catalogue/ironed.ts`: the type, and never a liquid), used by Add a
  wax, the wax's page, the plan and the sheet.
- **Moving someone's typed-in wax onto a shared one** keeps their box row:
  point `user_products.product_id` at the shared wax (amount, notes and photo
  live on the box row), then delete the old product only if no box row, wax
  job layer or `user_snow_ranges` row still names it. Done for the owner's GW
  Polar and LF Polar; ask first, it is their data.
- **The rules decide which wax types a layer may use, before any wax is
  scored**, so a type missing from the rules is invisible however well a wax
  fits. Liquid glide was a race top coat only; a recreational box of liquids
  (the owner's, at +3.5 °C) got no glide suggestion at all until
  `20261228000000` added it to the recreational glide layer (weight 1, like
  synthetic). When a wax "is not suggested", check the `rules` rows for its
  category first; rules are data, live as soon as they are written.
- **A graphite base is a mark on the wax, not a rule** (`graphite_base`,
  `20261287000000`, the owner's approval and trigger, 20 December 2026;
  `graphiteWanted`, `graphiteLayer` in `engine.ts`). A graphite glider is a
  hydrocarbon by category, so a rule could not tell it from the day's wax.
  When the box holds a marked wax it is the base layer: in every race plan
  (Skigo: "always" under a race wax; it replaces a base/prep pick there), and
  in an everyday plan only on dirty, icy, transformed or man-made snow (the
  owner's trigger; a second ironed layer is otherwise work for little gain).
  The layer's note explains why (the owner asked for the explanation), it is
  then left out of every other layer, and with none in the box nothing is
  offered to buy. Mark a wax only from its maker's own words.
  **Eleven are marked** (`20261288000000`, the owner's picks from the
  makers' wording, which the migration quotes): Skigo FFT Graphite, Star MAP
  Black, Vola Graphite LM, Rode Racing Glide Graphite, Rex Original Black
  and NF SISU Black, Vauhti RACE LDR Black (molybdenum, so the plan says
  "Base wax", not "Graphite base") and Dominator Graphite Zoom; then
  `20261289000000` (the owner's request, same day) Star MAP200, Dominator
  RENEW G and HWK's new Prototyp W19 Powder Black (0 to +10 °C, HWK's
  general range: it prints no Nordic one). A marked wax whose name lacks
  "graphite" is called a base wax on the plan, though MAP200 and RENEW G hold
  graphite: the word is only the plan's label. Swix
  Marathon Black and TS10 Black ("alone or as a base") were left out at the
  owner's choice; Start's site was unreachable. **A marked wax with a
  printed range is the base only on a day its range reaches**
  (`graphiteReaches`, the owner's call): several are cold-snow bases. Only
  the base picked is kept out of the other layers.
- **A rule's note is about its own wax category** (`noteFor` in
  `lib/recommend/engine.ts`): a layer shows the note of the rule whose
  category matches its pick (or, with no pick, its first category), else
  none. It once showed the first note of any matching rule, so "Quick option
  without an iron" (the paste and liquid glide rules') sat under an ironed
  glide wax, and the owner could not tell what it referred to. Write a note
  for the wax its rule names, never for the layer.
- **Skin care is filed under Cleaners and solvents, not Grip** (the owner's
  call, `20261227000000`): beside the skin cleaners. Its category stays
  `skin_care`, so the engine (by category and layer role) still uses it on a
  skin ski's skin_care layer, and a wax job's layer offers Cleaners and
  solvents on grip layers too. `products.category_group` is generated: change
  it with `alter column … set expression` (PostgreSQL 17) and change
  `CATEGORY_GROUPS` in `lib/catalogue/labels.ts` with it.
- **Temperature ranges read warmer end first** ("−1 to −10 °C"), as wax
  packaging prints them: `formatRange`, the engine's reasons, the forecast
  card and History's filter chip. Entry boxes stay From (colder) / To, but a
  range typed the other way round, as the tin prints it, is turned round on
  save (`colderFirst` in `lib/wax-box/ranges.ts`, in `formRecord`): refused as
  "runs backwards", it cost the owner a wax and its photo. The catalogue CSV
  still reports one, since there it is a mistake in a file.
- **Venues is a `DataChart`** (the owner's request, 29 December 2026;
  `lib/venues/chart.ts`, `venues-chart.tsx`): yours and shared in one chart,
  filtered on the page. Home sits second so Make home is in view on a phone.
  Hidden ones show only with Hidden ticked, where Show again is. Its Filter
  has Country and Region (the owner's request, same day; Region was Province or state), read from
  each venue's Area by `placeOf`; only places in the list are offered. **Country and Region are columns too** (30
  December 2026), read the same way, never stored: an Area abroad is always town, region, country (`detailOf`).
- **Venues the admin adds are shared; everyone else's are their own.** A
  trigger (`share_admin_venue`) clears `user_id` on an admin's insert, and a
  second insert policy allows exactly that. It follows the admin role, not an
  address; the owner's own account is the one admin today.
  The admin can also delete a shared venue (Venues page, two taps); a
  security-definer trigger (`keep_venue_name`) first copies its name onto
  every session that named it, other users' included, as `venue_label`.

## Organizations, trips and races

The owner's request of 10 December 2026, in three parts built in order and
tested between: Part 1 Organizations (and trips), Part 2 Quick entry (a
spreadsheet grid), Part 3 skier feedback by link. Part 1 is
`20261268000000`.

- **Every rule about an organization goes through `can_use_organization()`.**
  Today it is "you made it". Sharing a club with another account later adds
  an `organization_accounts` table and widens that one function (plus a rule
  letting an account read a skier in an organization it shares); skiers,
  trips and wax jobs stay owned by whoever made them, so nothing moves. The
  advisor flags the function as callable by signed-in users: intended, it
  only answers about the caller's own rows.
- **An organization is deleted only once archived** (`20261299000000`, the
  owner's request, 29 December 2026; a policy, not only the screen, and only
  the account that made it, never `can_use_organization()`). `/delete` on its
  page says what goes (who was in it, staff, contact, logo file) and what
  stays (skiers, wax jobs, trips). Never delete a skier with it. Once Club
  and Shop plans are paid, cancel the plan first. `update`
  is granted column by column, never `user_id`. Archived ones leave the
  lists and filters and keep their memberships and trips.
- **A membership's `user_id` is the skier's owner**, enforced by the
  composite foreign key to `skiers (id, user_id)`; trips and trip_skiers do
  the same. The account holder ("me") is not a `skiers` row, so is in no
  organization and on no trip.
- **Edit this organization, trip or race is a fold right under the name** on
  its page. It was called Details, at the foot, below every skier and staff
  row, and the owner thought nothing could be edited (22 December 2026).
- **A column grant needs a `revoke` first.** Hosted Supabase grants signed-in
  users everything on a new table, so `grant update (name, …)` alone takes
  nothing away. On the live database an account calling it directly could
  have handed its own organization to another, until `20261291000000` (22
  December 2026, the owner's yes) revoked all and granted only what the app
  uses; `20261292000000` did the same for `organization_staff` and
  `feedback_requests`. A new column the app must update there needs its own
  `grant update (column)`, or the save says "permission denied".
- **`rls_check.sql` was stopping before the organization rules** (found the
  same day): a wrong number type and two rows with no owner. Read
  its exit code, not its last lines: it must end with 0, no FAIL.
- **Trips and organizations are on the Team tab** (`/team`, the UX plan's
  layout 3, the owner's answer 4 B, 13 December 2026): coming-up trips,
  then active organizations, each list with its + New. It lights for
  `/trips` and `/account/organizations` too, and Account no longer does for
  the latter. Trips were on the Sessions tab (the owner's answer 1 of Part
  1) and organizations under Account → Settings; both moved. It is hidden only
  for an account that answered "My own skis" on the welcome screen (below). The
  trip and organization rows are `components/team-rows.tsx`, shared with
  their own lists. A day's feedback page has **Copy all links**
  (`CopyAllLinks`): "Name: link", one line a skier, for the team chat. A trip's skiers come from an organization (everyone, or one
  group label, matched whatever its capitals: `inGroup`) or one by one.
  `wax_sessions.trip_id` exists for Part 2; deleting a trip keeps its wax jobs.
- **The welcome screen asks who you wax for** (`/welcome`, the UX plan's
  layout 5, 17 December 2026; `profiles.waxes_for`, `20261286000000`, own or
  team, the one database change of Phase 3, approved). `/auth/confirm` sends
  a confirmed sign-up there while the answer is null; it is outside `(app)`,
  so it has no tab bar. It also asks guided or expert. "My own skis" hides
  the Team tab (`showsTeam`, read once a request by `loadWaxesFor`), the
  skiers step of Getting started and a skier's Organizations section (unless
  the skier is already in one); a team gets "Add your team, club or shop"
  after the style step, and the skiers step is required. **Null behaves as
  team**, so every account made before it keeps what it had. Changed on Your
  Preferences. The layout's loading bar still draws six tabs, so an "own"
  account sees Team for a moment while the page streams in.
- **Quick entry's grid is ours, not a library's** (`components/grid/skier-grid.tsx`,
  rules in `lib/skiers/rows.ts`). The owner's spec asked for a grid library;
  RevoGrid was tried in Chromium and typed a whole row into one cell on Tab,
  pasted a block as one row and never reported new rows. Real text boxes keep
  the iPad's keyboard, paste and suggestions; Tab, Enter and the arrows are
  added. A paste with a tab or a line break fills across and down, a first
  line of headings is matched by name, extra cells go to notes. Saving is
  never all-or-nothing (`saveSkierRows`): saved rows leave the grid, the
  rest stay with why. A name already on the account must be answered (use
  that skier, filling only blanks, or add a new one under `uniqueName`, such
  as "Anna Sm."), and editing that skier keeps the longer name. The grid's
  unsaved rows are kept on the device (`wax.skierGrid:<org>`). Under 640 px
  it is a one-skier form calling the same action.
- **The skis grid is the skiers grid's twin** (`components/grid/ski-grid.tsx`,
  `lib/skis/grid-rows.ts`, `saveSkiRows`; the UX plan's layout 3, part 3c):
  a row per pair for the organization's skiers only, a skier named by shown
  name, whole name or a first name nobody else in it has. Each row is turned
  into the ski form's fields (`skiForm`) and goes through `readSki`, so it
  cannot drift from Add a pair of skis. A pair left unnamed is called by its
  maker and kind (`defaultSkiName`, "Fischer skate"), shown greyed in the
  cell. A name the skier already has is refused (`pairKey`), so a second
  Save after a dropped connection makes no copies. Draft `wax.skiGrid:<org>`.
- **A skier's whole name is kept beside the shown one** (`first_name`,
  `last_name`, `20261269000000`); `name` ("Anna S.") is still what every
  screen shows and what is unique. Contact details and feedback consent are
  on the skier; `feedback_consent_at` is set and cleared by a trigger
  (`stamp_feedback_consent`), never by the app, so the date cannot be faked.
- **The wax jobs grid** (`/trips/[id]/jobs/new`, `components/grid/wax-grid.tsx`,
  `lib/trips/wax-rows.ts`, `trips/grid-actions.ts`): a row per skier on the
  trip, for one day, morning or afternoon (`PARTS`), at one venue; the owner
  confirmed one glide wax, one top coat and one grip wax per row, Waxed by
  (`wax_sessions.waxed_by`, `20261270000000`, plain text: waxers are rarely
  users) and the trip's skiers listed from the start. A row starts on the
  skier's only pair, or their only pair of their usual technique
  (`defaultPair`); a skier with no pair picks classic or skate. That day's
  weather is looked up once and shared by every job (forecast conditions may
  be shared). A wax is matched to the box by its full name, else kept as
  `custom_product`. Each job is waxed (a past day is also done, so it opens on
  How did it go?); a pair that already has a job that day is refused, so a
  second Save after a dropped connection makes no copies. A race trip saves
  race mode. A saved row is cleared but keeps its skier, pair and Waxed by,
  for the next day. On a phone each skier is one compact row (name, pair,
  waxes, a tick), opened in place by a tap, under **Same wax for ticked
  skiers** (a glide and a grip box given to every ticked row, grip only to
  classic: `sameWaxFor`); the owner's layout 3, 13 December 2026.
  **The trip bar** (sticky above the grid) names the trip, the wax box and
  the day and time, each with Change. **Wax box** (All my waxes or a named
  box) narrows the wax boxes' suggestions; a name typed is still matched to
  any wax owned on Save. **Suggest for everyone** (`suggestWaxRows`) looks
  up the day's weather once and runs the planner's own `buildRecommendation`
  once per kind of ski (`suggestionKind`: skate, or classic and grip type),
  with the trip's mode and the picked box, and names only box waxes (the
  answer card's lead picks, `headlines`; grip only kick or cover); it fills
  only rows with no wax yet (`fillSuggestions`). **Copy … to ticked rows**
  is on every screen size and copies the whole row's waxes (`copyRowTo`).
  The engine is untouched: this only asks it.
- **Staff are not skiers** (`organization_staff`, `20261271000000`, the
  owner's request and choices): wax techs, coaches who do not ski, a shop's
  employees, volunteers. A skiers row would have put them in every skier
  list, so they are a list of their own on the organization's page, with a
  role (`STAFF_ROLES`) and optional email and phone, under
  `can_use_organization()` like the rest of an organization. A coach who
  skis stays a skier with the Coach role. Waxed by stays plain text: the
  grid only suggests staff names first (`waxerNames`), so renaming or
  removing someone changes no wax job. History's Waxed by filter finds the
  sessions first (`sessionsWaxedBy`): `wax_session_list` has no waxed_by.
- **Skier feedback is a token, and the public page reads no table**
  (`20261272000000`, Part 3). A link is a `feedback_requests` row: 144
  random bits, one wax job of one skier, 14 days, used once. Only the
  account that waxed reads its rows. `/feedback/[token]` (outside `(app)`,
  in `isPublicPath`) calls three security definer functions as anon through
  `createPublicClient()`: `feedback_view` (first name, day, venue, event,
  the organization's name and logo, whether to ask Grip; nothing else),
  `submit_feedback` and `feedback_opt_out`. The advisor flags all three as
  callable by anon: intended, they are the page. Answers are written only
  by `submit_feedback`; no role has insert on `feedback_responses`.
  The owner's choices: a link only with `feedback_consent` (the insert
  policy checks it); an unrated job takes the skier's Glide and Grip as its
  rating and is completed; a job the waxer rated keeps theirs. Grip is
  asked only on a classic job with a grip layer other than skin care
  (`feedback_has_grip`). Opt-out works on any existing link, used or
  expired. A new link closes the open ones (`expires_at` is the one column
  the owner may update). Delivery is Share, Copy link and a QR code drawn
  on the server (`qrcode`); email (Resend) is to come and would take
  `FeedbackLink` (`lib/feedback/links.ts`), so nothing assumes how a link
  travels. The link is built from the request's host, so a link made on a
  Vercel preview points at the preview, which skiers cannot open (Vercel's
  sign-in); real links are made on the live site.
- **A day's links from a trip** (`/trips/[id]/feedback`, step 2): the
  day's waxed jobs of the account's skiers, everyone or one organization
  (`dayRows` in `lib/feedback/day.ts`, read by the page and by
  `makeDayLinks` alike). Make links skips a job already answered or with an
  open link, so a second press makes nothing; it never closes a link, unlike
  a single job's Make a new link. Only the picked day's job ids are sent in
  `.in()`, so a long trip does not grow the address.
- **History shows the answers as columns, not a filter of their own**
  (Skier's glide, Skier's grip, Skier's comment; the spreadsheet's last
  three columns, after the old ones so a sheet read by position still
  lines up). The spec's "filter by rating and by organization" were
  already there; an answer that filled a job's rating is filtered as a
  rating. `loadAnswers` reads the whole small table rather than a list of
  ids, and an error leaves the columns empty rather than History down.
- **An organization's logo is in a public bucket** (`org-logos`, the
  owner's call: the feedback page has no session): PNG, JPG or WebP, 2 MB,
  never SVG (it can carry script), written only to the account's own
  folder, `<user>/<organization>/<file>`, kept as uploaded so a PNG keeps its
  transparency. `logoUrl` builds the address; nothing else is public.
- **The owner's other answers, for Part 2 and 3:** a bulk wax job uses the
  trip's venue and that day's weather and does not wait for Today's
  conditions, as a past day already does (2); a wax typed into the grid that
  is not in the box is saved by name for that job only, `custom_product` (3);
  the security summary PDF is redone once Part 3 ships (4).

## Plans and fees (limits built but off; no payment yet)

The owner's plan for charging, once skiers, clubs and shops work (10
December 2026), recorded so the code is shaped for it. No payment is
built, and the trial's limits are built but switched off (below). The first step, begun 22 December 2026: each account's use is counted on the Admin page (`admin_usage()`).
Still to do when asked: record each account's and organization's plan, and
count an organization's skiers and staff.

- **The plans:** Individual (yearly, with a free trial), Family (yearly, up
  to six family members), Club (yearly, one tier up to 100 members, another
  over 100), Shop (yearly, no limit). Individual and Family belong to an
  account; Club and Shop belong to an organization (its `kind`), so a club
  shared between accounts later keeps its plan.
- **Staff are their own count, not members, and unlimited on every plan**
  (the owner's answer 1, and "Staff unlimited"). A staff person who also
  skis gets a skier record as well, which is counted as a skier.
- **A Club or Shop plan includes its holder's own Individual use** (answer 2).
- **A skier is counted once in every entity they are added to** (answer 3):
  in a family and a club, they count in both.
- **Trials are limits, not only days** (answer 4): an Individual trial is a
  number of skis and waxes; a Club or Shop trial is a number of skiers,
  skis and waxes. The numbers are the owner's to choose.
- Counting goes through one place (as `can_use_organization()` does for
  access), so a rule changes in one function.
- **Prices and limits, the owner's decisions of 29 December 2026** (all a
  year, in Canadian dollars):
  - Trial: free, 2 pairs of skis, 4 waxes (2 glide, 2 grip; other products do
    not count), 1 skier. A Club or Shop trial: 5 skiers, 5 pairs, 10 waxes.
  - Individual $19.95, Family $29.95, Club $69.95 (up to 100 skiers) or $89.95
    (over 100), Shop $99.95 (no limit on skiers).
  - With no plan, a person sees everything and cannot create new records.
  - A trial account stays active six months from the day it was created,
    unless they subscribe; then read only for one year, then deleted.
  - Read only still lets a session under way be rated, and History be
    downloaded.
  - **Built (step 1):** `account_plans` (`20261296000000`), a row only once
    needed (none means a trial), and a Free tick on Admin → Each
    account. An admin may write only `free`; `plan` waits for the payment
    service. Next: trial limits and read only, then Stripe, then the scan.
  - **Built (step 2), switched off:** trial limits and read only
    (`20261297000000`). **On:** `update public.plan_settings set limits_from =
    now();`, only on the owner's word; null switches off. The database
    refuses (`enforce_plan`, code `WX001`, before insert only: nothing held is
    ever taken away, and editing, rating, conditions and photos still work);
    the screens only explain (`PlanNote`, `ReadOnlyBar`, `/account/plan`),
    with numbers from `my_plan()`, never repeated in the app. A button with no
    place for a reason calls `redirectIfRefused`. A new table people add to
    needs the `zz_enforce_plan` trigger. A new wax type is listed in
    `enforce_plan` too (a test compares). Having an organization in use is
    what makes a trial a club's or shop's; one skier means one besides you.
    The advisor flags `my_plan()` as callable by signed-in users: intended,
    it answers about the caller only.
  - **Admin → Each account is a `DataChart`** (the owner's request: a list
    would grow unwieldy), its filters worked on the page. A row just ticked
    stays put and in view until a filter or the sort changes (`settled`), so
    ticking down the list never puts another account under the finger.
  - **The owner took the suggestions for the rest** (29 December): a lapsed
    paid plan is read only for three years, then deleted; an email goes 30
    days and again 7 days before any deletion; everyone's six months start on
    the day the limits go live, not the day they joined. The deletion itself
    still needs the owner's separate yes before it is switched on.
  - Scanning a group of waxes is for paid plans, never the trial (4 waxes
    leave nothing to scan). How many scans waits until one has been tried on
    real waxes. Until then Add a wax shows it greyed, marked Paid feature.

## Payments (Stripe, built in steps, switched off)

The owner's approval of 29 December 2026: Stripe, built to attach and detach,
and **everything the owner controls about it is in Admin → Payments**. A
customer's own buttons (buy, manage) will be on Your plan, only while the
switch lets them see it. Yearly plans renew by themselves with an email first;
a full refund within 14 days; Canada only for now; no tax (the owner expects
less than $30,000 in 2027).

- **The switch** (`payment_settings.mode`, `20261300000000`): off, admin (only
  the owner), on. It hides what is sold and nothing else: people who have paid
  keep their plan, and Stripe's messages are still recorded. On needs Stripe's
  live key; with the test key a made-up card would buy a plan.
- **It touches the app in two places**: `account_plans.plan`, which
  `record_subscription()` sets, and the buttons on Your plan. To remove it,
  delete `src/lib/payments`, `src/components/payments`, `src/app/api/stripe` and
  `account/admin/payments`, its row on Admin, `PaidPlans` and `loadMyPayments`
  on Your plan and Account, the path in `isPublicPath` and the `stripe` package. Trial limits are another switch and need none of it.
- **The webhook asks Stripe, and believes only the signature.** It takes the
  subscription's id from a signed message and reads it back, so a repeat or a
  late message is harmless. It is the one use of `createServiceClient()`.
- **A plan is read from the price's metadata (`plan`), never its lookup key**,
  which moves to the new price when a price changes.
- A purchase with a test card is kept (`live` false) and never counts. The
  preview and the live site share a database, so this matters.
- Secrets are the owner's to paste into Vercel, never the chat:
  `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SUPABASE_SECRET_KEY`.
- **The plans in Stripe are made by a button** on Admin → Payments
  (`setUpCatalogue`), never by hand: five products, a yearly price each and the
  settings of Stripe's Manage page. Prices live in `plans.ts`; after changing
  one, press the button again. A price in Stripe that differs from the screen
  is never sold (`isRightPrice`), and those already paying keep the old one.
  The switch will not leave Off until all five are there.
- **Buying leaves the app by `location.assign`**, not a form: the security
  headers refuse a form posted to another site. Coming back goes through
  `/api/stripe/return`, which asks Stripe at once; if that fails the page says
  not to pay again and the webhook finishes it.
- **Manage my plan is Stripe's own page.** A larger plan starts at once for the
  difference, a smaller one when the year is up; cancelling keeps the year.
  It works with the switch off. A refund is made in Stripe, from the row under
  Purchases on Admin → Payments, and does not end the plan by itself.
- **Canada only is asked for, not enforced**: the page says so and Stripe takes
  a billing address, but a card from elsewhere would still go through.
- **Step 4 must also turn on** Stripe's email before a renewal and its receipts
  (the owner's, in Stripe; no code can check them). Until then no screen
  promises that email.
- Tested so far only against a stand-in for Stripe.
- **What a paid plan holds** (step 3, `20261301000000`, in `plan_state()`):
  skiers besides you, Individual 1 (the owner's yes, 29 December 2026:
  one extra skier within the one account, never a second sign-in), Family 5, the smaller Club 100, the
  larger Club and Shop no limit. Skis and waxes have none, staff never count. **The
  trial's switch (`limits_from`) starts these too**: until then nobody is held
  to anything, or someone paying would get less than someone who is not. A
  move to a smaller plan takes nothing away.
- **A plan that lapses is read only at once**, because the six months are long
  past; one refunded in its first days goes back to what was left of the trial.
  `account_plans.lapsed_plan` and `lapsed_at` name it (three years, then
  deletion, count from there). Set by `record_subscription()`, so nothing else
  reads the payment tables.
- **The last organization of a Club or Shop plan that renews cannot be deleted**
  (`plan_needs_organization()`, in the delete policy): cancel the plan first.
  The advisor flags it as callable by signed-in users: intended, it answers
  about the caller only.
- **Still to build:** 4, the rehearsal with test cards.

## Shop accounts (built in three steps)

The owner's request of 29 December 2026: an account ticked **Shop** on Admin →
Each account (`account_plans.shop`, `20261305000000`) works its own way. Ski
labels stays its own tick, a paid extra: a shop without it sees a short sales
pitch (`LabelsPitch`), which must promise only what is built.

- **The tick changes what is shown, never what may be read.** `loadShop()`
  (`lib/shop/load.ts`) is the one test, null for everyone else. An account that
  is not a shop must look exactly as before.
- **A customer is a `skiers` row**; only the word differs. Write a sentence once,
  with "skier" in it, through `loadSay()` (server) or `useSay()` (client). A new
  screen a shop can reach does the same.
- **Always expert, and Today is the shop, its logo, its tech, Today's wax and Record a wax job**: a shop
  does not know where or when its customers ski. No picker, weather, day or rating.
- **Today's wax** (the owner's idea and choices, 30 December 2026; `organizations.day_wax`,
  `20261312000000`, `lib/shop/day-wax.ts`): set on Today, it fills in each new wax job until the shop's own day
  ends, worked out from `set_at` on reading, so nothing clears it. It only starts a form: never write it into a
  job already begun, finished or saved for later, and Wax the same way again keeps its own job's waxes. A layer
  from it is marked `day` until anything on it is changed; grip ones hide on skate and on classic pairs that take
  no grip wax (`layersFor`), and an untouched one does not make a draft worth restoring. Shops only for now; clubs
  and teams are a later idea, and it is of no use to a person or a family.
  **Choosing it brings back the location, forecast and snow, inside Set Today's Wax only** (the owner's yes, the same
  day; `day-wax-place.tsx`, `place` in the same column): Today itself stays without them. The forecast is for 10:00,
  or now if later (`skiStart`), and Today or Tomorrow is asked because a shop often waxes for the next day. Its air
  fills in each job's Expected temperature, marked `prefilled` in a draft so it does not count as work begun. The
  place never reaches the label's page: a shop does not know where one customer skis. Use the last one again takes
  a fresh forecast; it is on an empty new wax job too, under "Today's wax is not set", and Clear asks first (both 30 December 2026:
  the owner cleared it with a stray tap and took the empty form for a fault). The card never lists the last one's waxes while none is set: the owner read them as chosen.
  **Its list is the places within 150 km of the shop's home**, nearest first, with the last one used (`nearbyIds`, the
  owner's yes, same day: a shop in Alberta was offered Swiss ones). By distance, not province, for a shop near a
  border; Show all locations brings in the rest, grouped, and with no home everything shows.
  Its heading names the place once set, not bold (the owner's layout), so the line under it does not (`dayLine`).
  A place chosen is always saved: saved before its forecast came to the screen, the save reads the forecast itself,
  and with none `air` and `snow` are null and the card says so. It was once dropped in silence.
  **The arrow beside the temperature reads the forecast again, from now on** (the owner's idea, same day;
  `refreshDayWax`): waxes, jobs already started and snow corrected by hand (`corrected`) stay. With no answer nothing
  changes. A wax the air has left behind is named on the card (`outOfRange`, the planner's own `temperatureBasis`),
  never changed. The forecast behind it is kept 15 minutes (`fetchHours`; an hour for one this
  device fetched), so a second tap may show the same figure.
- **The tech is picked on Today, beside the shop's name** (the owner's idea and choices, 31 December 2026; `lib/shop/tech.ts`,
  `TechPicker`): a cookie, not a column, so two benches each have their own, and it ends with the shop's day. `saveShopJob`
  writes the name to `waxed_by` (plain text, as everywhere) when a job is finished: a job saved for later has none, and an
  edit never changes it. Plain text with an arrow, no box: the owner found one too strong on the photo. Optional, set in this one place, and never printed on the
  label; its page says "Fred S." (Ski stickers, below).
- **Customers takes Team's place, right after Today** (other accounts' tabs keep their order), and is the shop's own organization page, without
  roles, groups or trips. `/team` and `/trips` say so (`NotForShops`), not a redirect.
- **A shop's name is its organization's, set under Edit this shop only.** Your Preferences
  leaves out the person's name, body, home venue and Plans start as, and `saveSettings`
  leaves alone any field the form did not send.
- **The two spreadsheet links are a box of their own at the foot of Customers**, clear of the list, and a shop's rows there
  are an eighth shorter (the owner's note, 31 December 2026). A club's page is unchanged.
- **Set up your shop asks for a home location** until there is one: it is how a shop abroad gets its own list of places.
- **Customers lists only who is new or was waxed for in the last 24 hours** (the owner's
  request, 30 December; `splitRecent`), above a folded `DataChart` of everyone, All customers. It held only
  the older ones for a day and was hidden with none, which the owner took for missing.
  Its heading, "New, or waxed for in the last 24 hours", stays: "New customers created…" was tried on 31 December 2026 and
  put back, as the list holds regulars just waxed for too.
- **A Customer ID belongs to one customer**, whatever its capitals. The Customers
  screens, the wax job and the Shop numbers card check it (`idTaken`); the database does not.
- **A Transaction number may repeat, but another customer's is asked about** (the owner's yes, 30 December 2026;
  `numberInUse`, `lib/shop/same-number.ts`): one receipt may cover two pairs or a family, so never make it unique. **Use it
  anyway** is not a submit button: Enter presses a form's first one, and a scanner types Enter.
- **Two pictures, for shops only** (`organizations.icon_path`, `20261306000000`, the owner's
  yes): the logo for labels, their page and Customers, and an optional round icon for
  small circles. On a label, a logo twice as wide as it is tall stands alone
  (`standsAlone`): it holds the name. **A real shop's logo is never committed**, not as a
  sample or a fixture; the shop uploads its own.
- Lists start on Everyone (`listKey`): nobody is picked on Today.
- **A shop is not shown what it cannot use** (31 December 2026): no Tools, named wax boxes, brands to buy, Kick or humidity
  filters, Share a summary, or birth year, weight and feedback consent on a customer. Each is hidden, never deleted, and a save
  leaves alone what its form did not ask (`updateCustomer`, `saveSettings`).
- **A customer has their whole name on the shop's own screens** (`shownIn`, `fullName`), as two may both be "Anna B.". The
  names come from `loadSkierContext`; a new read of `skiers (name)` must go through one of the two. Labels, their page and
  anything public keep to initials.
- **Step 2, the shop's wax job, is built** (`20261307000000`, `history/new/shop-job.tsx`,
  `history/shop-actions.ts`, `lib/shop/wax-job.ts`): Customer ID and Transaction number
  first (exact match, whatever its capitals), or a name, or a new customer; then their
  skis, the waxes and Finish, which makes the pair's label the first time and opens the page that prints it.
  - **Finished means finished** (the owner's rule, same day): a shop's job is done once
    waxed. It is saved `completed` with no rating, so it is in History and never on
    Sessions, and **no shop screen asks for a rating**, Strava, a feedback link or a day
    skied. `awaiting_ski` stays true, as no day is known. Sessions lists only jobs
    **Saved for later** (`waxed_at` null): skis taken in, not waxed yet.
  - **The form follows the owner's chosen drawing** (31 December 2026): customer, Transaction number, skis, waxes, then
    **More** (date, race or recreational, Expected temperature, Glide Finish) and Hot Box. **Today's wax must show on a phone
    without scrolling**, so nothing new goes above the waxes. Up to four pairs are buttons (`SKI_BUTTONS`), which send the
    technique themselves; more keep the pull-down with Skate and Classic. A layer shows its wax and Suggest, the rest folded.
    Suggest with no temperature opens More at the box. A tapped customer goes straight on, and what was typed is dropped:
    it is part of a name, and must never be saved as their ID.
  - **Enter never saves a shop's wax job** (31 December 2026): it presses a form's first button, Save for later here, and a
    scanner types Enter after every number.
  - **Suggest** is one layer's answer from the planner itself, at the optional Expected
    temperature (`expected_temp_c`, air), from the shop's box only. The engine is untouched.
    A grip layer needs a snow type too, so it takes `guessSnowType` from the temperature
    alone and its note says which snow it assumed.
  - **Hot Box** (`hot_box`, the owner's idea): stored warm at least 24 hours after waxing.
    A tick on the job, not a wax. It and the temperature show on the label's page.
  - **Find by number and the Excel download are on History for a shop** (the owner's
    call, same day), never on Customers: there the box read as the start of a new wax job.
    Other accounts keep them on the organization's page.
    So a shop's History has **no row of customers' photos** (the owner's call, 30 December):
    opened for one customer it says so, with Show everyone. Compare and Skis have none either.
    **Every Customer ID box takes part of a name too** (the owner's request, same day;
    `components/shop/customer-box.tsx`, `lib/shop/find-customer.ts`): it lists customers with
    their IDs, and a tap picks one. A name typed there is never saved as an ID (`looksLikeId`).
    **Grip has three answers there** (the owner's rule, 30 December 2026; `lib/shop/grip.ts`): the
    customer's rating, NA when the shop waxed no grip, a dash when it did and nobody has rated it.
    **Venue says Waiting** until the customer rates it (`WAITING`, the owner's request, same day); a dash means rated, no place given.
    Its chart has no Strava, Pace, Skier's glide or Skier's grip column either (`SHOP_HISTORY_SET`, the owner's call),
    and leads with Customer, Customer ID and Transaction number (`shopNumbers`). Its Filter fold is in the order the owner drew (31 December 2026): Rated
    (`byRated`, filtered after the read), Waxed by, Technique, Kind, then Period above Venue, and no Organization.
    **Venue and Snow temperature there filter what the chart shows** (`byShown`, `place`): a shop's job has neither of its own, so
    asked of the database they found nothing. A new filter for shops must ask where its column's value comes from. **Rated**, before Glide, is Y or N:
    whether the customer has answered, not whether the job holds a rating. Its columns are saved
    under their own key, `wax.shopHistoryChart`.
  - **Wax the same way again asks for the next customer** (the owner's request, 30 December):
    `from` rides through every step of choosing one, and only the skis and the Transaction number are not copied.
  - **A customer waxed for before starts on "Choose the skis"** (the owner's request, 30 December), even with one
    pair, and on Wax the same way again: they may have brought another. Only a Ski ID, or a ski
    label scanned where that is switched on, picks the pair; a first job starts on their only one.
  - The shop's form is also its Edit. An older job with a day and a place keeps the full
    form, or its place and conditions would be lost. An edit carries ratings through hidden
    boxes, so step 3's answers survive one.
- **Step 3, the customer's rating, is built** (`20261308000000`, `label_ratings`,
  `lib/labels/rating.ts`, `s/[code]/rate.tsx`): whoever scans a shop's label may rate the
  first day, glide (and grip, when there is grip wax), with no account.
  - **Once for each wax job, and never changed**, by the shop either: the table grants only
    reading, and a new label for the same job does not open it again. `label_rate()` is the
    only way in; it refuses the shop itself and any account not ticked Shop. The advisor
    flags it as callable by anyone: intended.
  - **The shop, signed in, sees the same questions with Send switched off** (`preview`, the owner's request, 31 December 2026), on a
    rated wax too, or its Preview the rating screen button would open none.
  - The page says only that a wax was rated, never what was said. The answer is also the
    job's own rating, so History and the spreadsheet have it, **in place of any older one**
    (`20261309000000`: "Customer's rating is the important one"); `keepCustomerRating` holds it
    through an edit.
  - **The temperature is what Insights needs and a shop cannot know** (the owner's request, 30
    December 2026; `20261311000000`): a day and a listed place fill it in while the customer watches
    (`lookUpDay`), and otherwise, or if it felt different, they type it. A rating's air with no snow
    beside it is the customer's own figure, and the wax job says so (`ratedLine`). All optional: a
    rating without it is still worth having.
  - **The day starts on Today, so a place alone fetches the temperature** (the owner's point, same day: they
    rated Lake Louise with no day tapped, and nothing was looked up). The place is optional: one on our ski
    area list, or a town by name (`lib/venues/town.ts`, Open-Meteo's names, Canada's first). The page names the
    place and day it found; one it cannot find is kept as words. **A tap on the chosen day must still do something** (the
    owner took Today for broken, 31 December 2026): it goes on to Where?, and a day with no other choice is words.
    A province typed by itself lists its places to tap (`placeChoices`), and is never a namesake town: "Yukon"
    found Yukon, Oklahoma. The open page never uses the map
    search: it allows one request a second, and strangers would use it up. When the weather
    service refuses the server, the visitor's phone asks it, as `DeviceForecast` does.
  - **Rating needs a signal, and the page says to scan again at home** (the owner's question and yes, 31 December 2026). The
    QR code is only a link, and a phone that never opened the page has nothing saved from us, so it cannot open offline. Keeping
    an unsent rating on the phone was offered and left out: it helps only somebody who opened the page with a signal.
  - The weather stays beside the rating, never on the label's page: that shows what the wax
    was chosen for. Insights reads it there (`withCustomerDay`) for a job with none of its own.

- **The live shop test account is the owner's demo shop: keep its data** (their word, 30
  December 2026). Five made-up customers and 80 made-up wax jobs, transaction numbers TEST-001
  to TEST-080, 30 October to 26 December 2026, each with a customer's rating and weather.
  Mostly skate and glide only, as a shop waxes; eight classic jobs have grip wax. Its techs are the two on its staff
  list, and every job with a name has one of theirs (31 December 2026). Never clear them
  as test data. They were written straight into the live database, so no file here makes them again.

## Ski stickers and labels (labels are built; a sticker nobody waxes for is not)

The owner's idea (10 December 2026): a shop, club or individual sticks a
QR code on a pair of skis to identify it, with the club's or shop's logo
and the MyWaxPlanner.com address on the sticker. The labels for shops, further
down, came from it; a sticker for its own sake is not built. The
owner's answers:

- **No skier's name**, ever: not on the sticker, and not on what a
  stranger sees when scanning one (skiers are often children).
- **One at a time on a label printer**, on weatherproof poly labels for
  Dymo-type printers, 1 × 2⅛ in (about 25 × 54 mm; the owner's example is
  Uline S-24732). The sticker may be at most 3.55 cm wide on the ski, so
  the 25 mm side goes across it. A thermal label printer prints black
  only: the logo prints in black and white. (The owner first said vinyl
  from a print shop; the labeller replaced that.)
- **The first scan identifies the pair.** Each sticker carries its own
  short random code; scanning it on the Add a pair of skis card ties it to
  that pair. After that, scanning is optional, at the start of a wax job,
  to pick the pair.
- **A stranger's scan shows the club's or shop's name and logo**, nothing
  else (an individual's sticker shows only My Wax Planner).
- **A sold or deleted pair's sticker is switched off**, never handed on.

**Ski labels for shops, as a paid extra** (the owner's idea, 29 December 2026;
all three steps built, below): set-up for printing labels with the shop's
logo, the skier's **initials** (the owner's answer, never the name), a QR code
and the Ski ID (the date, until 31 December), at $299 once plus $39.89 **a year** for maintenance, on top of the
yearly plan.
The QR code holds a **short link** (the owner's yes, 29 December 2026) to a page
with the shop's name, logo and web address, the day's conditions and the waxes
applied, for anyone who scans it, and never the skier. All of it as text in the
code would print too fine for a 25 mm label. This widens "only the shop's name
and logo", above, for these labels alone.
**One label for each pair of skis, printed once** (the owner's idea and yes, 31 December 2026;
`20261314000000`; it was one for each wax job). `ski_labels` holds a `ski_id` or a `session_id`, never
both: a pair's shows its latest finished waxing (`label_session()`), and those printed before, for one wax job, keep
showing that job. Finish makes the pair's label the first time; after that there is nothing to print (`?saved=labelled`). It
prints the Ski ID where the date was, as a day would soon be wrong. A pair that changes hands loses its label, by
trigger. Private is for the pair. Once waxed again, the wax job before can no longer be rated, and a rating page left
open is refused (`waxed_at` sent with the form). Read a job's label through `findLabel` (`lib/labels/find.ts`).
**The page names the tech as "Fred S."** (the owner's request, same day), cut short in `label_view()`, for shops only.
A made-up sample is at `/s/sample` (public, reads nothing; its first home, a
private Claude page, showed nothing on the owner's phone). At 54 × 25.4 mm its
link reads back even at a label printer's 203 dpi. Real pages are `/s/<code>`,
and end with a link to www.mywaxplanner.com (the owner's request). Its heading is
"Finishing glide for A.S.": the initials printed on the label (the owner's words,
29 December 2026), and nothing else about the skier.
The label itself prints MyWaxPlanner.com under the Ski ID, 7.5 pt (the owner's
request, same day).
**The conditions are the ones the wax was chosen for, never where or when the shop
waxed** (the owner's rule, 29 December 2026): a skier may have skis waxed today for
another place on another day. So the page reads the wax job's own saved
conditions (its venue, its day and that forecast), names both beside them, and
never looks the weather up again at a scan. A wax job for a day not chosen yet
(`awaiting_ski`) has none, and the page says so.
The date printed on an older label, for one wax job, is the day it was waxed (the owner's answer, same
day); the page shows both days.
**Room for the shop's own Customer ID and Transaction number** (the owner's idea,
same day; built, step 3 below): seen only by
the shop's account, signed in. **Never inside the QR code**, which any phone can
read in full: they sit in the database beside the wax job, and the public page is
never sent them. Both optional plain text (their formats are unknown). The
customer ID belongs to the skier in that organization, so it is typed once; the
transaction number belongs to the wax job. Ways to meet a shop's system, simplest
first: type or scan the number in; search by either; both as columns in a
spreadsheet (**Download wax jobs** on the organization's page: every wax job for
the days chosen, rated or not, with the skier's **full name**, the owner's yes;
the label and its page keep to initials); a web address the shop sets, with a place for the number, as an Open
in our system button; a direct connection only once a real shop names its system.
**The first three are agreed for the labels' first version** (the owner's yes, same
day); the button and the direct connection wait.
A shop can mark the wax **private** (the owner's rule, same day): a casual scan
then reads "Wax: Private", with the conditions and the shop still shown, and the
shop, signed in, sees the waxes. The page must never be sent them: private is
decided on the server, not hidden on the screen. Taken as one choice for the
whole wax job (the pair, since 31 December), changeable after printing, since the page is read at each scan.
Every layer is listed, as the link's size does not depend on them, the finishing
glide first. Most shops apply no grip wax (the owner's word), so Grip shows only
when there is one, never as missing. If waxes are ever printed on the label
itself, where room is short: the finishing glide, and the grip if any.
**Step 1 is built** (`20261302000000`, `ski_labels`, `lib/labels`,
`components/labels`): a wax job's page has Make a ski label once waxed (never on
a later day, which is the same waxing), and the page is `/s/<code>`, drawn by the
same card as the sample.
- **An admin, or an account ticked Ski labels on Admin → Each account**
  (`account_plans.labels`, `20261303000000`, the owner's yes), by the insert policy
  and the card alike. This is how labels are turned on for a paying shop. Unticked,
  no new ones; those made keep working, and keep their card (print, change, delete).
- **The code is 11 characters and no longer**: with `https://www.mywaxplanner.com/s/`
  that is 42 bytes, the most a version 3 code holds; one more and every dot
  shrinks. The app cannot choose it, and it never changes.
- **Signed in as its maker, the page starts with ← Back to the wax job** and opens in the
  same window: the installed app has no back button, and the owner was stuck there.
  The wax job's own back link never returns to it, and `/history/<id>` and `/session/<id>` are one page on the trail (`lib/nav/trail.ts`):
  counted as two, the two links pointed at each other.
- **A label's shop is chosen when it is made and never changed** (the owner's rule, 31 December 2026; `saveLabel` ignores one
  sent with a change). Its page shows the QR code to its maker only: anyone else has just scanned it.
- **`label_view()` is the page's only door**, and the advisor flags it as callable
  by anyone: intended. It leaves the waxes out of a private label unless its own
  account asks, so the page asks with the visitor's session.
- **Step 2, printing** (`/session/[id]/label`, `lib/labels/print.ts`): a PDF of
  exactly 54 × 25.4 mm, or `?paper=letter`, the same at true size on Letter to try
  without a label printer. It is drawn on the server with `pdf-lib`, in its built-in
  bold face (Barlow is here only as web files, which it cannot embed); the logo is
  turned grey and stretched to full black by `sharp`. The QR code is **one shape**,
  not a square a dot, which showed hairlines. On an iPad the PDF goes to the share
  sheet, never a tab: opened in the installed app it would have no way back.
  Not yet tried on a real label printer: which one, and whether its app takes a
  PDF, is still to learn (some take only pictures).
- **Step 3, the shop's numbers** (`20261304000000`, `lib/labels/shop-jobs.ts`):
  `skier_organizations.customer_id` and `wax_sessions.transaction_no`, on a wax job's
  Shop numbers card (from the waxing on, not only once waxed: the paperwork comes in
  with the skis) and in a member's Edit. An organization's page has Wax jobs: Find by
  either number, and the spreadsheet. All of it only for accounts that may make labels
  (`mayUseLabels`). `save_wax_session()` does not know `transaction_no`; it is saved
  on its own. Copies and later days do not carry it: a transaction is one wax job.
  `rls_check.sql` proves `label_view()` never sends either; keep a new public
  function to named columns. The Customer ID should be the shop's own number, never
  a phone number or an email. **The download is a real Excel file, not
  a CSV** (the owner's request, 29 December 2026): Excel drops a CSV's leading zeros
  (0042 opens as 42). `lib/xlsx/write.ts` writes it with no library: text cells stay
  text and days are real dates. History's download stays a CSV.
- **Label scanning** (the owner's idea and choice, 30 December 2026; `account_plans.scan`, `20261313000000`): a tick of
  its own on Admin → Each account, off by default, quiet and greyed where a shop would use it, until a real scanner
  has been tried. A scanner types the QR code's link and Enter into the Customer ID box (`readLabelLink`); the label
  leads to its pair (an older one, to its wax job and so the pair) and the customer, read from the shop's own rows. The tick only shows it; no
  policy depends on it. `readNumber` refuses a label's link as anyone's number, ticked or not.
- **Every pair has a Ski ID** (`skis.code`, `20261310000000`, `lib/skis/code.ts`, the owner's
  request, 30 December 2026), in every account: six letters and digits made by a trigger, shown as
  K7M-4QX, never changed or given out again (`ski_codes` keeps the used ones). It is **not in the QR
  code**, which is full: the label's code leads to the pair, and
  `label_view()` sends maker, model and Ski ID. Never send the pair's own name, which may hold a
  customer's. A shop's Customer ID box takes a Ski ID too, looked for after a Customer ID and never
  saved as one.
- The QR code is always the live www address in production, whatever address the
  app is open at. On a preview it points at the preview.

So a label's code is its own row, not a column on `skis`, and never the pair's id.
Still to check: how the owner's iPad reaches the label printer (a
wireless model, or the maker's own app taking a PDF; the app makes a PDF), and whether a
label lasts a season of skiing, scraping and hot wax, now that it stays on the ski.

## Scan a group of waxes (on trial)

The owner's idea (12 December 2026), built while they had no waxes to try it
on, so it is **switched off by default and made to come out cleanly**:

- **Shown only when `ANTHROPIC_API_KEY` is set in Vercel and the user is an
  admin** (`scanAvailable` in `lib/wax-scan/available.ts`). Without both, Add
  a wax shows it greyed as a paid feature (above), and `/wax-box/scan` and `/api/wax-scan` refuse. Removing
  the variable switches it off; nothing else changes.
- **To remove it entirely:** delete `src/lib/wax-scan`,
  `src/app/(app)/wax-box/scan` and `src/app/api/wax-scan`, take `ScanLink`
  out of `wax-box/add/page.tsx`, and drop `@anthropic-ai/sdk`. There is no
  table or migration to undo.
- **The AI only reads the labels; the code matches** (`read.ts`, then
  `match.ts`). A reading is never saved: it is matched against the shared
  catalogue, which is the authority, and the skier confirms every row before
  anything is added. A wax not found is sent to Add a wax as usual.
- **An iron temperature typed there is the skier's own**
  (`user_snow_ranges.iron_temp_c`), asked only for an ironed glide wax with
  no figure; the catalogue is never written.
- The photo goes to a route handler (a server action's body limit is too
  small), shrunk on the device to 2000 px first. Glide and grip are
  scanned as separate photos, as the owner described.

## Forgot password and adding waxes

- **A reset link lands on `/auth/confirm`, like the sign-up link**, so no new
  Redirect URL is needed in Supabase. The route sends a reset to the fixed
  `/account/password` (never a path named by the link): `type=recovery` when
  the email template sends a token hash, else the session's `amr`
  (`isRecoverySession`). Supabase's default link is a PKCE code, which only
  works in the browser that asked for it; hence "open it on this device, in
  this browser". Switching the Reset Password template to
  `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`
  would lift that; it is the owner's to change in Supabase (ask first).
  The request says the same thing whether or not an account exists.
- **Every password box is `PasswordInput`** (`components/password-input.tsx`,
  the owner's request): a Show/Hide button inside the box's right end,
  `type="button"` so a tap never submits. A new password field uses it too.
- **Quick add is on Wax box itself** (the UX plan's layout 4, `BoxSearch`,
  `quickAddWax`, `lib/wax-box/quick.ts`): the search follows typing (a GET
  form underneath, so Search works before the JavaScript loads), lists the
  skier's matching waxes, then the shared list's as rows that are one
  submit button each with a large +. The chips above the list (`?box=`)
  open a named box: the groups show only its waxes, and a + puts the wax in
  it as well, including a wax already owned (its box row is kept). The
  Shopping list and My wax boxes always count every wax. Discontinued waxes
  sort to the foot of their group (`boxOrder`). No barcode: the catalogue
  holds none.
- **Add a wax ticks, then adds once** (`WaxPicker`, `addKnownWaxes`): ticks
  live in `sessionStorage` (`wax.addPicked`) because every search reloads the
  page; they are cleared on Add. The per-row Add button is gone, so one wax
  is a tick and Add. `/wax-box?added=` may repeat, one per wax just added.

## Venue search (OpenStreetMap)

- **"Town, XX" must find every listed area** (a test tries all of them): the first
  version knew "British Columbia" but not "BC". An empty answer in the province asked
  for is looked for in the others (`findElsewhere`), as the owner once sought Fernie
  in Alberta. A row whose trails are not on the map says in a comment what its pin is.
- **Our own list of Canadian ski areas is searched first** (the owner's yes,
  29 December 2026; `lib/venues/ski-areas.ts`, the rows in
  `ski-areas-canada.ts`), and the whole map only when it has nothing or the
  skier taps Not here? Search the whole map (`wide=1`). It is code, not a
  table: nothing on Venues shows an area until somebody adds it. **Every
  position is from OpenStreetMap** (its search, or the mapped trails nearby),
  which allows this with the credit on the page; the height is looked up at
  the search, as for any result.
  OpenSkiMap was only a checklist of names: 107 of its 165 named Canadian
  areas come from Skimap.org, whose terms are unknown, so take nothing else
  from it. An area with neither a named place nor trails on the map was left
  out rather than put at its town. Nordic Pulse's list is not to be copied
  without its permission. Add an old name or a club to `also`.
- **Nominatim allows one request a second.** The search once sent five at
  once; from Vercel's shared servers the extras were refused, and a refused
  search reads as "nothing found". `osmSlot()` in `lib/weather/forecast.ts`
  queues every Nominatim call a second apart, so a search takes several
  seconds and the Search button says "Searching…". Add words to the search
  only knowing each costs a second.
- **Nominatim matches names, not what a place is.** "Rossland" never finds
  Black Jack Cross Country Ski Club, so the search also looks around the
  first resort or town found (`anchorOf`, a bounded viewbox, about 40 km)
  for "ski", "nordic" and "cross country" in English, keeping only places that are ski
  places by kind. So **each country is asked in its own words**
  (`lib/venues/ski-words.ts`, the owner's idea, 30 December 2026), and `[landuse=winter_sports]` finds what the map
  marks as a ski area in any language, mostly downhill. Add a word only after trying it on the real map: many
  obvious ones find nothing. "Nordic" in a Nordic country is not skiing: Vestmarka was listed under a bible museum.
  Cross-country trails mapped only as lines, with no named centre (common in Japan and parts of the Alps), are
  still not found. **The same place under every town means the reach is too wide or the word too general** (the owner's
  report, 30 December 2026: a skills park). `kindFromName` drops skills parks and Alpine "ski clubs", which are downhill;
  `nameWithTown` gives a bare "Langlaufzentrum" its town; a building counts only when named a biathlon arena.
  To try the search, call `searchPlaces` for several neighbouring towns, not one. **The town searched for leads the ski areas**
  (`markTown`, the owner's yes, 30 December 2026: Seefeld in Tirol was ninth). "Downhill" only where the map's tags or a
  lift in the name say so (`kindFromTags`); most ski areas say neither, so a line above the list explains, and none is
  guessed. A place 10 km or more from the town says how far (`away`), and comes after the town; in the Alps nothing past
  15 km is listed (`nearbyKm`), or the same few places repeat for every town. At most eight nearby places, or they push the one searched for off the list.
  OpenStreetMap's Overpass API (trails by tag, any language) was tried that day from two public servers: every
  request was refused, timed out or found nothing, so it is no good for a search somebody waits for.
- **A place named exactly as searched comes first** (`isTheOne`, 29 December
  2026), but never a town, a peak or a lake: "Rossland" is typed to find its
  ski club. The map has only a place's current name: "Hardwood Hills" does not
  find Hardwood Ski and Bike.
- **Open-Meteo refuses a burst of requests (429).** Every page view once
  fetched the forecast afresh, and from Vercel's shared servers Today showed
  "The weather service refused the request (429)". `fetchHours` now caches
  the answer for 15 minutes (`cache: "force-cache"`, `next.revalidate` 900;
  Next keeps only a 200), shared by every screen and skier for that venue,
  and tries a busy refusal once more after a short pause. That was not enough:
  from Vercel the refusals lasted hours. **The owner chose the lasting fix:
  the skier's device asks instead** (`20261243000000`). When the server is
  refused (`ForecastError.refused`), `forecastFor` returns a `deviceUrl` and
  the screen shows `DeviceForecast`, which fetches it in the browser (its own
  address, its own allowance) and hands the reply to `saveDeviceForecast`;
  that checks the address and the reply's shape (`isOpenMeteo`) and keeps it
  in `device_forecasts` for that account only, an hour (`readDeviceForecast`,
  read first by every `forecastFor`). The device asks two weeks back
  (`DEVICE_PAST_DAYS`), so Record a wax job and the saves find it too. It
  asks by itself once per address every two minutes, then offers Try again,
  so a reply the server cannot use never loops. A new screen showing a
  forecast error must render `DeviceForecast` when `deviceUrl` is set.
- **A venue in Canada asks for Canada's model** (`gem_seamless`, `inCanada` in
  `lib/weather/canada.ts`; the owner's yes, 29 December 2026). Open-Meteo's
  own choice for the Rockies was the American HRRR, near its northern edge:
  about +3 °C at Canmore on a −7 °C morning, when Canada's model said −7.3.
  Elsewhere the choice is left to Open-Meteo. A forecast is a model's figure,
  not a thermometer's. To compare models, add `models=a,b,c` to the request
  (api.open-meteo.com is on this environment's allowed hosts; a 429 there is
  the shared address, so try again).
- To test the search from a session: `NODE_USE_ENV_PROXY=1
  NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt npx tsx` a script calling
  `searchPlaces`; plain Node fetch ignores the proxy.

## Forms that take a moment

- **A page whose parts save as they go still needs a way out that saves.**
  A wax's page saves the photo on pick and the amount on a tap, so it had no
  Save button and the owner did not know how to finish. Its last button is
  Save and return to my wax box: a second submit in the notes form
  (`name="then" value="box"`), because a plain link back would drop notes
  typed and not yet saved. React's form action does pass the pressed
  button's name and value (checked with a two-button page).
- **Saving a profile returns to the page it was opened from** (the owner's
  request): a skier's page and Your Preferences send a hidden `back` field
  (`BackField`, the same page the "← back" link would open, from the trail)
  and the action redirects there through `safeBack`, which allows only a page
  of this app and never a form. With no trail: a skier to Account, Your
  Preferences to Account (it was Today while it was a card on Account). Adding a skier still stays put, for adding a team.
- **No example numbers inside number boxes.** Grey placeholders such as
  "−8" and "−2" in Your snow range read to the owner as real values; the
  boxes are empty and the example is written underneath ("For example −2 to
  −8"). Words on the screen say "the app suggests", never "plans", which is
  the code's word. Say who sees a thing, not "only you": "Only you see this"
  on Your snow range read as possibly admin-only, so it now says the range is
  private to each skier and changes only their own suggestions. The card's
  intro is the owner's own wording; change it only when they ask.
- **A refused save is brought into view.** Add a wax says why just above its
  button, at the foot of a long form; on the iPad that went unseen, the owner
  added a photo and left, and nothing was saved. `WaxForm` scrolls the reason
  into view each time and says "Not saved yet". A long form's error belongs
  where the eye is, not only where the button is.

- **A button that starts slow work says so and takes no more taps.**
  `ConfirmDelete` shows "Deleting…" and disables itself through
  `useFormStatus` (it must be a child of the `<form>`). A Delete that looked
  unchanged for two seconds was tapped again and again. Every other plain
  form button uses `SubmitButton` (`components/submit-button.tsx`):
  `pendingLabel` swaps its words ("Saving…"), `pendingNote` adds a line under
  a card-like button, and with `name` and `value` only the pressed one of a
  row changes (a wax's amount). On /carry it matters most: its cards create
  a session, and a double tap could make two. A new plain `<button
  type="submit">` that waits on the server uses it too.
- **Nothing may appear above a list somebody is tapping down.** On Tools the
  first tick finishes Getting started's last step, and its card arrived above
  the list: Back to Today landed where the next tool had been, and a second
  tap left the page (the owner's report, 22 December 2026). `SetupNext` sits
  below the list there. Its other pages have one choice, not a list to tick.
- **A failure must not look like an empty list.** The Sessions tab once said
  "No sessions under way" when its read failed, which reads as sessions lost.
  Check `error` on every read whose emptiness is shown: throw when the screen
  is about that read (the Sessions tab, /carry's sections), so the error
  screen says so; say what could not be loaded when it is a side part
  (History's filters, Account's invitations); and on Today, which must not go
  down for a count, leave out what a failed count would get wrong (the setup
  checklist) or keep what it would hide (Record a ski on previously waxed skis).
  An update that RLS may refuse also counts rows (`.select("id")`) and throws
  on none: `setAmount` and the venue actions once failed silently.
- **Error and Not found screens** (`app/error.tsx`, `app/not-found.tsx` and
  the pair in `(app)`, sharing `ErrorScreen` and `NotFoundScreen`): plain
  words, Try again (Next 16's `retry`, which fetches again) and Go to Today.
  Next's own pages had no way back, a dead end in the installed app. The
  `(app)` pair keeps the tab bar; an address matching no screen gets the
  root one, without it. A server action that throws lands on the error
  screen too, so a failed button is never silent.
- **A list of sessions deletes with an X, not a swipe** (the owner asked for
  an easier delete and chose between the two). The Sessions tab's rows take `ConfirmDelete` with `icon`: an X, then Delete or
  Keep in its place. A swipe is invisible until known and fights scrolling on
  the iPad; the X is always in sight. Other lists keep the word Delete.
- **A deploy while a page is open can freeze it** until it is reloaded; the
  owner hit this on the preview while changes were being pushed. Reloading is
  the fix, so `UpdateBar` offers it: every five minutes, and whenever the app
  comes back on screen, it asks `/api/version` which build is live and shows
  "A new version is ready · Reload" above the tab bar when it differs from the
  page's own. Both read `NEXT_PUBLIC_BUILD` (the commit, set in
  `next.config.ts`), so they cannot disagree within one deployment; the route
  calls `connection()` because the build otherwise prerendered it, and the
  proxy skips it, as every open page asks it.
- **Waxing notes are private; the video library is shared.** Both are on
  the Learn tab, but `learn_notes` is each skier's own (owner-only policies)
  while `learn_videos` is written by admins for everyone. Don't merge them.
  The one exception: an admin may publish their own note (`published`;
  only an admin may set it, by policy), and everyone reads it, read only.
  The writer alone still edits or deletes it.
  A note's text is shown as plain text (`whitespace-pre-wrap`), never as HTML
  or markdown. The third tab, Glossary, is neither: it is written in the code
  (`lib/learn/glossary.ts`), the same for everyone, with no table and nothing
  to edit on screen; terms are added there by a change, as they come up.
- **Video topics: change the label, never the key.** `TOPIC_LABELS` is what
  people read ("Grip" for `grip_hardwax`, "Base prep" for `cleaning`); the
  keys are in the database's check and every saved video. The list is the
  owner's eight (22 December 2026). The check still allows `grip_klister` and
  `race_prep`, no longer offered and used by no video; a test checks that
  every topic offered is one it allows.
- **A shop has its own how-to guide**, `src/lib/learn/shop-how-to.ts` (31 December 2026), on the same page: at most 400 words, the
  label parts only with Ski labels on. Change it when a shop's screen changes. It has no shared copy.
- **The how-to guide is `src/lib/learn/how-to.ts`**, and the shareable Claude
  Docs copy (artifact L54pdhQXd8XPcuqfVHq2Kh) is edited by hand to match.
  Update both when a screen changes. **It is short on purpose** (the owner's
  call, 28 December 2026: "No one will read it"): it had grown to over 5,000
  words, a sentence with each change, and is now about 1,000. Say how to do
  the main things; what a screen already explains stays off it. When
  something goes in, take something out: `how-to.test.ts` caps the whole at
  1,100 words, a part at 6 steps and a step at 35 words. The owner edited the
  words by hand on a printed copy (29 December 2026): keep their wording.

## The app icon and installing

- **The icon is the owner's choice: a waxing iron on a ski, a snowflake cut
  into its plate** (10 December 2026, option D of six irons, after a sheet of
  six snowflakes and a sheet of six "make it ours" ideas). It replaced a wax
  drop holding a snowflake with an orange dot, which people read as a drop of
  blood: keep red and orange out of it. It is drawn at 90% so the ski's ends
  stay inside the maskable safe zone (a circle of 40% of the size); a new
  drawing must too. Show the owner a sheet of options, at icon, home-screen
  and tab size, before changing it again. The design system's Logos tile names
  it; change it too.
- **One drawing, every size.** `src/app/icon.svg` is the icon; change it, then
  run `node scripts/make-icons.mjs`, which renders the others in the
  preinstalled Chromium (no image library). iPhone/iPad and Android's
  maskable icon are full-bleed squares, because the phone cuts its own shape;
  a rounded one would show blue corners inside the phone's rounding.
- **`public/icons/` is not fingerprinted**: a redrawn icon keeps its address, and
  a phone that installed the app may keep the old picture. Next adds a hash
  to `apple-icon.png`, `icon.svg` and `favicon.ico` itself.
- **Installed, the app has no reload arrow and no address bar** (`display:
  standalone`). The update bar is the only way to a new version there, and
  every screen needs its own way back.
- The manifest and `/api/version` skip `proxy.ts`: a phone fetches the
  manifest with no session, and neither needs one.

## Where the server runs

- **The database is in Oregon (Supabase us-west-2), so the server runs in
  Portland** (`vercel.json`, `"regions": ["pdx1"]`). Vercel's default was
  Washington, D.C. (`iad1`, read off `x-vercel-id`), and every database call
  crossed the continent: switching Today's location took 2.3 to 2.8 s on the
  live site (6 December 2026, the test account), most of it in the server
  action's re-render of Today. Keep the two together if either moves.
- **Today's Location card folds once a location is picked** (the owner's
  call): the `<details>` is keyed on the venue, so the new one arrives shut.
  The same trick folds the skier picker (keyed on the picked skier).
- **A tap that waits on the server says so at once.** The location list's
  rows (`VenueChoice`) fill their circle and say "Switching…" through
  `useFormStatus`, as `ConfirmDelete` does; a row that looks untouched for two
  seconds gets tapped again.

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
  `HTTPS_PROXY=http://127.0.0.1:9` (and `NO_PROXY=127.0.0.1,localhost`, for the database): otherwise it reads the stored forecast, or reaches the service directly.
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

## iPad and Chrome on iOS (WebKit)

- WebKit ignores `height` on a native `<select>`; selects use
  `appearance: none` with a drawn arrow, and text inputs are pinned to 40 px to
  match (`globals.css`, deliberately outside any layer).
- A `<summary>` styled as a plain row still drew a disclosure triangle in
  Chrome on iPad; `summary.list-none` hides it.
- Every tap target is at least 44 px (`min-h-11`).
- The bottom tab bar is fixed to the screen's bottom, and the iPad keyboard
  left it floating partway up the page after typing. It is put away while a
  text box has focus (`BottomTabs`) and the page nudged when the keyboard
  closes.
- A `required` field the browser cannot show (the Classic/Skate radios are
  `sr-only`) blocks submit with no message at all: Save on Record a wax job
  "did nothing". Forms use `noValidate` and show the server's message instead.
  Add a wax was the one that still relied on the browser, and on an iPhone in
  production its button did nothing (the photo uploaded, no save arrived). It
  is `noValidate` now; a number box the browser cannot read
  (`validity.badInput`, which reaches FormData as blank) is named before
  submitting rather than dropped.
- **A box that can hold a minus is `type="number" step="any"` with no
  `inputMode`.** On an iPhone `inputMode="decimal"` (or `numeric`) is a keypad
  with no minus key, so a temperature below zero could not be typed in Add a
  wax; the iPad shows the full keyboard for the same setting, which is why it
  went unseen. Keep the keypad only for boxes that are never negative
  (weights, lengths, iron temperatures).
- `min-height` beats `height`, so `min-h-11` (44 px) on a select overruled the
  40 px pin and every pull-down stood 4 px taller than the text box beside it.
  The select rule in `globals.css` sets both. Measure a size in a browser
  rather than reading the classes.

## React

- **No "Add…" choice inside a pull-down.** On iPad (Chrome, Apple's
  engine) choosing one showed it and opened nothing, so adding a wax or a
  pair is a link under the list (+ Add a wax to the list, + Add a pair of skis to the list).
- **Never set state in a form's capture handler** (`onInputCapture`,
  `onClickCapture`). With React 19 a parent re-rendering in the capture
  phase throws away a controlled child input's keystroke: the wax job draft
  did this, and the Add a pair of skis and Add a wax boxes would not take
  typing (proved with a two-component page; the draft now saves from plain
  `addEventListener` listeners and a ref, with no re-render).

## Waxing steps

- **A step that uses a technique gets a How?** (`lib/recommend/how.ts`),
  because "Cork it in, then brush with horsehair" assumes a skier who knows
  what corking in is (the owner's point). The explanations are matched on
  the step's words, not stored, so saved plans have them too. **A new step
  wording in the engine's procedure needs a matching entry**, or the coverage
  test in `engine.test.ts` fails naming the step. Open for guided waxers,
  folded for experts; on the step list it sits outside the tick's label, so
  opening it never ticks the step.
- **A step is written for the product picked, not only the tools owned.**
  The cleaning step chose "Hot scrape: iron in … and scrape it off" whenever
  the skier owned an iron, so the owner's Vauhti Clean & Glide (a liquid
  cleaner) was to be ironed and scraped. A hot scrape is now only for a
  cleaning wax (`base_prep`, not liquid); a liquid cleaner is wiped on and
  left to dry. Check the picked product's category and form before writing a
  wax step, as the glide layer already does for liquids.
- **How a wax goes on is the maker's, and lives on the wax** (`roto_wool`,
  set by migration from the maker's word): Swix makes its TS Turbo blocks
  for the wool roto brush, no iron (so are Masterwax's Master Power waxes,
  "applied in a cold way just with a rotor wool applicator", `20261240000000`,
  and Star's NEXT Block waxes, `20261241000000`), and the owner supplied Swix's steps
  (load at about 1500 RPM, run tip to tail with light pressure, both twice).
  Never infer it from a name. A skier without the brush gets the usual steps
  and the brush as missing, never a plan that cannot be followed.
  Two wool rotos (the owner's research from shop listings, `20261231000000`):
  short hair (`wool`, about 12 mm) applies; long hair (`wool_long`, about
  20 mm) polishes, after a liquid glide in place of horsehair and after a
  roto-wool wax when both are owned. The shop figures are worded as guidance;
  the 1500 RPM for applying is Swix's own. A roto fleece (`fleece`,
  `20261232000000`), the long-hair wool or the polishing roto (`polishing`, in
  the tools since the start, unused until the owner asked) buffs a liquid
  glide (dry fully,
  buff, nylon and fiberlene) in place of cork and horsehair; paste glide is
  left as it was. Say "felt applicator" in that step, not "cork": the word
  cork would pull in the Corking in How?.
  A nylon or horsehair roto brushes a liquid glide **in place of** the hand
  brush (the owner's call): cork, then the roto; or, after a buff, the roto
  and the fiberlene wipe last. The roto finish at the end of the glide steps
  is written only when some wax layer was not already brushed by the roto
  (`waxLayers > rotoBrushed`), so no wax is brushed twice; it names only the
  rotos owned.
- **A tool marked Needs replacing counts as not owned** (`usableTool`,
  `lib/tools/condition.ts`, read in `recommend/load.ts`), so the plan names it
  as missing: a plan once said to iron with an iron so marked. Worn still
  counts. The Tools page says so.
- **Tools are kinds, never makers** (`tools`: type, sub_type, size). A
  maker's line is ticked as the kind it is: Holmenkol's Speed Brushes, from
  its own pages, are roto brushes (Bronze → `brass_steel`, Fibre and Nylon →
  `nylon`, Rosshaar → `horsehair`, Speed Fleece → `fleece`, merino Wool →
  `wool_long`, Speed Stick Combi → `handle`). Asked to "add a brush maker",
  map its brushes like this rather than adding a brand to tools; the owner
  was offered a per-tool note (`user_tools.notes` exists, unused on screen)
  and has not asked for it.
- **One technique, two zones: when the advice differs, write two entries.**
  The owner's wording for corking in glide wax is "Rub a clean cork (not used
  on grip wax)", but the same How? also showed under the kick-wax and
  klister-cover steps, where it contradicted them. Those match "Corking in
  (grip wax)" (a cork kept for grip wax) first, and `howTo` then skips the
  glide one. Before rewording an explanation, check every step its pattern
  matches (the engine's grip steps too), not only the one in front of you.
- **"Liquid glide", never "liquid wax" or "liquid glider"** (the owner's
  term) on every screen: the type's label, the How? heading, the glossary
  and the engine's words. The category key stays `liquid_glider`.
- **No maker or model names in instructions** (the owner's rule): How?
  explanations, glossary entries and the guide say what to do, not whose
  product says so ("Do both twice", not "Swix says to do both twice"). The
  maker's word belongs in the migration comment that records the source. A
  plan's own steps still name the wax picked from the skier's box, since that
  is which bottle or block to use.
- **Learn → Glossary grows as words come up** (the owner's request, "start
  adding terms as they arise"). When a word confuses the owner, or a new
  screen, step or catalogue entry brings one in, add it to `WORDS` in
  `lib/learn/glossary.ts` in the same change. Every How? explanation is in
  the glossary already, filed under its word (`FILED_AS`), so a How? is never
  written twice. Plain words, no HTML; the test checks the order and that no
  How? is missing.

## Photos

- **A skier is a round photo with the name under it, not a name bubble**
  (the owner's request), everywhere a skier is named or picked:
  `SkierAvatar`. With no photo, a person's outline; "Everyone" is a group
  outline. Sizes are the owner's: 70 px (`md`: the picker, the Skis page, the
  photo cards) and 50 px (`sm`: the banner, Today, the Account list), 25 %
  bigger than first built; the name's width grows with them. On a 390 px
  phone the picker fits two to a row, which is fine. A new place that names or picks a skier uses it too.
  **The picked one is a tile filled with the accent, with a tick on the photo**
  (`selected` on a `skierTile`; the owner's request of 22 December 2026: a
  faint tile and a thin ring could barely be told). A skier only named, with
  nothing to pick, takes `named` instead: `selected` there drew a tick and an
  unseen ring on Today for a few hours.
  `loadSkierContext` signs every skier's photo and the account holder's
  (`mePhoto`) once per request, so a screen never signs its own. The photos
  are private to the account (`skier-photos`, owner-folder policies like
  wax-photos): a coach's athletes are children as often as not.

- **A photo preview is capped by the screen, not by a fixed height.** Wax
  photos are tall portrait shots of bottles, and a `max-h-48` (192 px) or
  `max-h-72` cap shrank a bottle to a sliver in a wide iPad card. The
  previews (Add a wax, a wax's Photo card, Picture for everyone) use
  `max-h-[70vh] w-full object-contain`: the full width, the whole photo.
  List thumbnails stay small squares on purpose.

- **A thumbnail falls back to the full photo** (`ThumbImg`,
  `lib/storage/thumb-fallback.ts`). Thumbnails are Supabase's image
  resizing (`signedPhotoUrls` with `thumb`), which answers a burst with "Too
  many requests" (429 in the storage log, 400 to the browser): on 7 December
  the owner's wax box of 20 photos showed about half blank. Each thumbnail's
  link carries its original's in the fragment (`#full=…`, never sent to the
  server), and `ThumbImg` swaps to it on error, also checking an image that
  failed before the page's JavaScript ran. Show a signed thumbnail through
  `ThumbImg` (the wax box, Add a wax's results, `SkierAvatar`), never a bare
  `<img>`. To find why a photo is blank, read the `storage_logs` attributes
  (`error.raw`), not only the edge log's status.

- **The background photos' strength is the owner's call** (`.background-photo`
  opacity in `globals.css`, light and dark set separately). They asked for
  10% stronger, twice, and got exactly that each time (0.11 → 0.121 →
  0.133, 0.16 → 0.176 → 0.194), not ten points more: change it by the owner's figure and say which reading was
  used. Cards stay solid, so no text ever sits on a photo; keep it that way
  at any strength. `public/` is not fingerprinted, so a replaced photo needs
  a new filename or phones keep the old one.

## The workflow review

**The newest is `WORKFLOW_REVIEW_2.md`** (31 December 2026, shops first): a numbered list, nothing built until the owner
picks. Mark an item done there when it ships. What follows is about the first one.

`WORKFLOW_REVIEW.md` (7 December 2026) maps the main journeys and ends with a
prioritised list. Its quick wins are done (1 to 7 in #200, 8 to 10 in
#202); the owner picks what comes next from the rest (the medium changes,
then the bigger features). One finding was wrong (an uninvited address
already had its own message); it is marked as a correction there. It describes the app as it was that day: check the code before
quoting a finding, and mark an item done there when it ships.

Where it stands (7 December 2026): 11 to 19 and 21 are done (#204 to
#209). **20, ski flex and skier weight for the grip zone, is parked at the
owner's word**: do not start it, or offer it as next, until they bring it
back; it needs their or an expert's rules first. **22, the shopping list,
was built on its own** (#210) after the owner saw a drawing: the box's Low
and Empty waxes in the last fold of Wax box, below the groups and folded
like them (the owner's place for it; it was a screen of its own,
`/wax-box/shopping`, for a day, which now redirects to Wax box), with Bought it (marks Full); Copy the list
was drawn and left out at the owner's word. Nothing from the forecast or the plans' "to buy" waxes: the owner
chose the box's own marks only. Ask before adding either.

## Insights charts

- **Every chart and list on Insights is a fold, closed by default** (the
  owner's call, 19 December 2026, `InsightFold`). The charts that read
  the air and the forecast (`lib/history/insight-charts.ts`) sit beside the
  list on the same topic, glide or grip (the owner's option 2), not in a
  block of their own. Each says what it found in one line
  (`insight-findings.ts`): what the numbers show, never advice.
- **The two buttons at the top are Glide and Grip** (the owner's words, 23
  December 2026; they were Glide wax and Grip wax), and they pick the wax,
  not the technique: Glide counts glide waxes from skate and classic days
  alike. Skate and Classic were considered and dropped the same day, as those
  names would be wrong unless each button also filtered the days.
- **A wax's range on these charts is the air range printed on it**
  (`published_temp_*` for an air brand); a wax with none draws no band. Your
  best wax for each snow temperature still uses the snow; leave it so.
- **Glide wax ratings (and Grip wax ratings) is one line per wax, on air
  temperature only** (the
  owner's design, 23 December 2026, from a prototype; `ratingLine`,
  `WaxLines`). It replaced two charts of dots, one on snow and one on air.
  The owner's calls: a short chart per wax stacked on one scale (92 px, at the
  card's real width, so an iPad does not stretch it), smooth lines, and a
  little less smoothing than first drawn: a day counts half as much
  one degree away and a quarter two away. Dashed means nothing was rated there,
  and a small dot marks each degree that was (the owner's yes, same day).
  The curve is monotone, so it cannot show a peak the averages do not have,
  and it stops at the coldest and warmest degree rated: gaps are filled in,
  nothing is guessed beyond them.
  Reading a degree swaps the average for "3.7 at −9°" ("~3.7" on a dash) and
  keeps the wax's total days in place (the owner's call). It once counted the
  days at that degree; that was nearly always 1, and the owner had it removed.
- **The forecast's air is read by id, not embedded**: a session has two
  conditions rows on composite keys, and PostgREST cannot pick one by the
  column name (it said "Could not find a relationship").
- **Which skate pair to take joins its averages with a slight curve**
  (`smoothCurve`, the owner's request, 23 December 2026): only the corners
  are rounded; it still goes through each 3-degree average.
- **The rating filter is plain number buttons, All and 1 to 5** (`RatingPick`,
  23 December 2026). It had a coloured dot per rating, left from the charts
  of dots, and the owner read it as a legend with nothing to explain. No
  label beside the buttons either: the intro says what a tap does.
- **Places are a list, not a colour each, on How far off the forecast was**
  (`forecastPlaces`, the owner's yes, 23 December 2026): a skier with a dozen
  places would get a dozen colours. Each says which way the day usually
  turned out; misses both ways read "either way", never averaged to "about
  right"; under three days is Other places. The season at a glance keeps
  its two colours, with Other places (grey) in its key, and is the last
  section on the page (the owner's call, same day).
- **No chart of pace against the glide rating** (Does the glide rating match
  the stopwatch?): the owner had it removed on 23 December 2026. Pace on each
  wax stays.
- Series colours are `--series-1` to `--series-3`, only on charts, each
  with a key in words.


- **A comparison table needs `table-fixed`.** Left to the browser, column
  widths follow their content, and on iPad Compare sessions gave the first
  session most of the row. Fixed layout plus a minimum width per column
  (`compare-table.tsx`) keeps columns equal and scrolls sideways on a phone.
- **Compare's picker uses History's filters, not a copy of them** (the
  owner's request, 12 December 2026: a long history was a long list to
  scan). `HistoryFilters` is the photo row, the Filter fold and the
  "Filtered by" summary for both pages; the picker's list is
  `historyQuery`, so it shows what History's chart would (rated only,
  Today's skier unless another, or Everyone, is picked; it once showed Today's skier's last 60,
  planned ones included). The filters and `ids` share the address; a
  session ticked earlier that the filters now hide is listed first under
  "Ticked already", so a filter never drops a tick, and `CarryTicks` sends
  the list's ticks with Apply Filter. Change a filter on one page and the
  other follows.
- **Compare sessions leads with How it went** (the owner's call, 12
  December 2026; `compareSections`, tested): the ratings are what a
  comparison is for. The column headings name each session's place and
  date, so the sections below can follow. **Wax** comes second (the
  owner's call, same day): the glide layers lined up by role, then a single
  Grip wax row listing every grip wax a classic session used, in prep
  order; there is no separate Grip wax section. Rows empty for every
  session are dropped, except Pace (`always`, the owner's call), which
  shows dashes until paces are entered. Conditions follow, and **Ski info**
  is last (once "When and where", renamed and moved by the owner, same
  day): skier, skis, technique, kind, event and Strava, with no Date or
  Venue rows because each column's heading names them (a race heading names
  its event, so the venue is a line under it). Ski info ends with a
  Strava row (`kind: "link"`, the owner's request): each value is checked
  by `readStravaLink` and drawn as View on Strava ↗; the row is never
  marked as differing, since two links always differ. Only the section
  headings are tinted; every row is white (the owner's call, 12 December
  2026), and a row that differs is bold with an accent bar on its label.

## Tailwind

- Two classes setting the same property on one element (`bg-surface` and
  `bg-active`) are decided by their order in the built stylesheet, not in the
  class list, and nothing warns. Today's tinted session cards stayed white for
  that reason. Give an element one class per property.

## Time zones

The server runs in UTC. "Today" and every date shown are the reader's: the
`ReaderZone` component writes the browser's zone to a `tz` cookie and
`readerTimeZone()` reads it on the server. A forecast's times are the venue's
own local time, never the phone's.
