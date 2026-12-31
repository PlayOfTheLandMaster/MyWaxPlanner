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

## Where the rest is

This file is what every change needs. Each subject's own rules are in a skill
in `.claude/skills/`, moved there word for word on 31 December 2026, when this
file had reached 173 KB. **Open the subject's skill before changing its code**,
and add a new rule there, not here, unless it holds for every screen.

| Working on | Read |
|---|---|
| Shop accounts, customers, Today's wax, a shop's wax job | [shops](.claude/skills/shops/SKILL.md) |
| Ski labels, their page, printing, scanning, Ski ID, shop numbers | [ski-labels](.claude/skills/ski-labels/SKILL.md) |
| Prices, trial limits, Stripe | [plans-payments](.claude/skills/plans-payments/SKILL.md) |
| Organizations, staff, trips, the grids, skier feedback links | [clubs-trips](.claude/skills/clubs-trips/SKILL.md) |
| Today, the planner, Record a wax job, rating, /carry, Strava, pace | [wax-sessions](.claude/skills/wax-sessions/SKILL.md) |
| How a wax is suggested, and the waxing steps | [suggestions](.claude/skills/suggestions/SKILL.md) |
| The wax box, skis, the shared catalogue, snow types, the wax scan | [wax-box](.claude/skills/wax-box/SKILL.md) |
| The yearly check of the makers' pages | [catalogue-refresh](.claude/skills/catalogue-refresh/SKILL.md) |
| History, its charts and filters, Insights, Compare | [history-insights](.claude/skills/history-insights/SKILL.md) |
| Venue search and the forecast | [venues-forecast](.claude/skills/venues-forecast/SKILL.md) |
| Account, passwords, Admin, the security summary | [account-admin](.claude/skills/account-admin/SKILL.md) |
| Learn, the glossary, the how-to guides | [learn-pages](.claude/skills/learn-pages/SKILL.md) |
| Colours, fonts, photos, the app icon, a new screen's look | [app-look](.claude/skills/app-look/SKILL.md) |
| Trying a change in a browser, the test and demo accounts | [browser-testing](.claude/skills/browser-testing/SKILL.md) |

**Never without the owner's word**, whatever the subject:

- change the suggestion logic, the data models or the database;
- switch on the trial limits or payments, or delete an account;
- remove or change the live shop test account's data: it is their demo shop;
- load the demo season into anyone else's account;
- commit a real shop's name or logo.

**With every change a person will notice:** a line in `CHANGELOG.md`, the README
where it describes that screen, and the how-to guide if it does
(`learn-pages`: something in, something out).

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
  are for temperatures and wax types only. A wax's is always `tinForRange`,
  drawn with `TIN_BG` or `TIN_EDGE`, so a wax is one colour on every screen. Red words or edges mean something is
  wrong (`--danger`); the one other red is `--now`, today's temperature on a chart.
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
  (`ConfirmDelete`). The main action of a long form sits in the `stickyBar`,
  a filter's Apply too: at the foot of History's fold it was missed.
  A tick box waits for that button like every other tick beside it, and never
  writes into another field: Days similar to today did each in turn (31
  December 2026), and read first as applied by itself, then as a default.
  There is no pull-to-refresh: the installed app has none on iOS, and
  `UpdateBar` covers a new version.
- **Touch:** every tap target is at least 44 px (`min-h-11`), and every
  pressable thing has an `active:` state, because a touchscreen has no hover.
  Text boxes and pull-downs are 40 px (the owner's choice).
- **A new screen needs its own feedback questions**: a line in
  `lib/app-feedback/pages.ts` (a test names any screen without one).
- **Check it:** render a new screen at 390 px and 1440 px, light and dark,
  before pushing (the `browser-testing` skill).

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
Stripe reports (the `plans-payments` skill).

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
  What they can do is on Account → Admin (the `account-admin` skill). Being an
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
- **Guided or expert** (`profiles.waxing_style`) is asked, never guessed from
  behaviour. Null means not chosen and behaves as guided. The pill on Today
  switches it in one tap (the owner's idea, 22 December 2026; it led to
  Account), with ⇄ to say so, and reads Guided mode or Expert mode; the
  choice's full name is **Expert Mode - I know what I'm doing**, their words.
- **A form that lists a skier's things is keyed on the skier.** A pick in the
  banner redraws the page but React keeps a client form's state, so the
  planner's skis screen went on showing the last skier's skis and wax type,
  and Record a wax job was built the same way (the owner's report, 22
  December 2026). The skis screen keys `SkiFields` on the skier and its
  banner's `returnTo` drops the old choices from the address; `SessionForm`
  is keyed on its draft's name, which holds the skier, so each keeps their
  own draft; History's filter form is keyed on its query, for Clear. A new
  screen with a picker and a form does the same.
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
- **Temperature ranges read warmer end first** ("−1 to −10 °C"), as wax
  packaging prints them: `formatRange`, the engine's reasons, the forecast
  card and History's filter chip. Entry boxes stay From (colder) / To, but a
  range typed the other way round, as the tin prints it, is turned round on
  save (`colderFirst` in `lib/wax-box/ranges.ts`, in `formRecord`): refused as
  "runs backwards", it cost the owner a wax and its photo. The catalogue CSV
  still reports one, since there it is a mistake in a file.
- **"Liquid glide", never "liquid wax" or "liquid glider"** (the owner's
  term) on every screen: the type's label, the How? heading, the glossary
  and the engine's words. The category key stays `liquid_glider`.
- **No maker or model names in instructions** (the owner's rule): How?
  explanations, glossary entries and the guide say what to do, not whose
  product says so ("Do both twice", not "Swix says to do both twice"). The
  maker's word belongs in the migration comment that records the source. A
  plan's own steps still name the wax picked from the skier's box, since that
  is which bottle or block to use.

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

## The workflow review

**The newest is `WORKFLOW_REVIEW_2.md`** (31 December 2026, shops first). All of it is done but **15, whether a shop
keeps its Sessions tab**: the owner's call, once the shop has been lived with, so do not start it. The rest of this section is
about the first review.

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
