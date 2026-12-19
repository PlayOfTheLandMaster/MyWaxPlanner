# Key jobs: screens, taps and fields

Phase 1, task 1.2 of `ux/PLAN.md`. Traced from the code as it stands on
13 December 2026 (no code was changed). Each job starts on Today (`/`) unless
stated.

## How things are counted

- **Screen**: one page load at a route. A fold opening or a stage change on the
  same page is not a new screen; a redirect to a new route is.
- **Tap**: any press: a button, a link, a radio choice, a tick box, a fold
  opened. A pull-down counts as **2** (open, then pick). Tapping into a text
  box to type is not counted as a tap; the box is counted as a field.
- **Required field**: the save is refused without it (checked against the
  server-side validators, not only the form). **Optional**: may be left as it
  is. **Pre-filled** fields are listed as optional unless the user must
  confirm them.
- Steps outside the app (email, a share sheet) are shown but kept out of the
  totals.
- Bottom tab bar (`src/components/bottom-tabs.tsx`): **Today, Sessions,
  History, Wax box, Learn**. Account is only reached from the round person
  icon at the top right of Today (`src/app/(app)/page.tsx`).

---

## 1. New user signs up and gets a first useful recommendation

### Preconditions and assumptions

- An admin has already added the person's email to `signup_invites` and sent
  them the sign-up link by hand (nothing emails an invitation; CLAUDE.md).
- A shared venue near them exists (otherwise see "No shared venue" below).
- Their waxes are on the shared catalogue and one search finds 5 of them.
- One pair of **classic waxable** skis; **guided** waxer; ticks 5 tools.
- Today's Skiing Conditions must be saved before the main button works
  (`recordBlocker`, `src/lib/snow/check.ts`).

### Path

| # | Screen (route · title) | Taps, in order (words as shown) | Fields |
|---|---|---|---|
| 1 | `/login` · My Wax Planner | **New here? Create an account** (1) · **Create account** (1) | Required: First name, Last initial, Email, Password (10+ characters) |
| – | Email (outside the app) | Open the message from noreply@mywaxplanner.com, tap its link (2, not counted) | – |
| 2 | `/` · Today | Getting started card: **Choose how you wax** (1) | – |
| 3 | `/account` · Account | **Guide me** (1) · then in the "Getting started" card that appears: **Pick a home venue** (1) | Required: how you wax (Guide me / I know what I'm doing) |
| 4 | `/venues` · Venues | **Make home** on a shared venue (1) · card: **Add your skis** (1) (see friction: the highlighted "Next →" is the optional *Add skiers you wax for*) | Required: a home venue |
| 5 | `/wax-box/skis/new` · Add skis | **Classic** (1) · Grip type pull-down (2) · Maker pull-down (2) · **Save skis** (1) | Required: Name, Technique, Maker, Grip type (classic only). Optional: Owner (only if skiers exist), Grip zone length (waxable), Model, Length, Base material, Grind / structure, Flex, Notes |
| 6 | `/wax-box/skis` · Wax box (Skis) | Card: **Add your waxes** (1) | – |
| 7 | `/wax-box/add` · Add a wax | Type in "Brand, name or type", **Search** (1) · tick 5 rows (5) · **Add 5 waxes to my box** (1) | Required: at least one tick (search text is the way to find them) |
| 8 | `/wax-box` · Wax box | Card: **Tick the tools you own** (1) | – |
| 9 | `/wax-box/tools` · Wax box (Tools) | Tick 5 tools (5) · card: **Back to Today →** (1) | Required for guided: one tool ticked. Optional: Condition… pull-down per tool |
| 10 | `/` · Today | **Today's Skiing Conditions** fold (1) · **Save today's conditions** (1) · **Start a new wax session** (1) | Optional (pre-filled from forecast): Snow temperature, Snowball test, Snow type, Track |
| 11 | `/plan/draft?c=…` · Plan a wax session | "Your skis" pull-down (2) · **Recreational** or **Race** (1) · Glide wax type pull-down (2) · **RECOMMEND** (1) | Required: pair of skis, Recreational or Race, Glide wax type. Optional: Whose skis (if skiers exist), Wax box (if named boxes exist) |

The plan ("Your plan") shows on the same screen. **Use this plan** (1 more)
saves it as a session; it is not needed to read the recommendation.

**Totals (guided, classic):** 11 screens (10 routes) · **37 taps** (+2 in
email) · **14 required fields** (4 sign-up, style, home venue, 4 skis, wax
ticks, a tool tick, 3 plan choices) · ~16 optional fields.

### Branches

- **Expert** (*I know what I'm doing*): the tools step is optional (−6
  taps). Today's main button becomes **Record a wax job**; the recommendation
  is the last link on Today, **What would the app suggest?** (same tap count
  as Start). After the waxes step there is no "You're set up" card: the
  checklist only says so when the page was opened with `?start=`, and
  `addKnownWaxes` redirects to `/wax-box?added=…` without it
  (`nextCard`, `src/lib/setup/steps.ts`; `src/app/(app)/wax-box/actions.ts`).
- **Skate**: no Grip type on the skis form (−2 taps, −1 field).
- **Waxes not on the shared list**: each one is the full form at the foot of
  `/wax-box/add` (see job 4): ~6 taps and 4 required fields per wax.
- **No shared venue nearby**: `/venues` → **Add a venue** (1) →
  `/venues/new`: search a place, **Search** (1), pick a result (1), then
  Name, Latitude, Longitude (required, filled by the pick), "Make this my
  home venue" tick (1), **Save venue** (1): about +5 taps.
- **Coach with skiers**: the optional *Add skiers you wax for* step opens
  `/account?start=skiers#skiers` with **+ Add a skier** open.

### Friction

- **The checklist's highlighted "Next →" after the venue is the optional
  *Add skiers you wax for*.** `nextCard` picks the first undone step,
  optional or not, so an individual skier is steered to a step that does not
  apply to them and must spot *Add your skis* lower down.
- **Seven setup stops before any recommendation.** Style, venue, skis, waxes,
  tools, Today's conditions, then four plan choices. Nothing is recommended
  until all are done; there is no "try it with a sample box" path.
- **The Venues list has no search or filter** (`src/app/(app)/venues/page.tsx`):
  every shared venue is a card with its own Make home button. Today's location
  picker has country/province filters and search; the setup page does not.
- **Maker is a required pull-down on the skis form** with no "Don't know";
  a borrowed or old pair needs *Other…* plus typing.
- **Tools card jumps in mid-task.** The first tick calls `refresh()`
  (`src/app/(app)/wax-box/tools/actions.ts`), which draws the "You're set up"
  card above the list while the user is still ticking.
- **Today's main button is greyed on first arrival** with "Enter Today's
  Skiing Conditions above first." The conditions are already filled from the
  forecast; the user only has to open the fold and press Save, but nothing
  says the values are ready to accept.
- **Step 2 says "Step 2 of 2"** on the skis screen, though step 1 was skipped
  (`src/app/(app)/plan/[id]/page.tsx`), and its heading is "Plan a wax
  session" while step 1 says "Plan a guided wax session" for the same user.
- **Nothing is pre-filled on the skis screen** (the owner's call): even a
  user with one pair must pick it from a pull-down.
- **Email confirmation is a dead end on another device.** The link is opened
  in the email app; the account works, but the person lands on Today in
  whatever browser the mail app opens, not the installed app.

---

## 2. Get a glide and grip recommendation for today (returning user)

### Preconditions and assumptions

- Home venue, skis and waxes are set up; guided waxer; at least one earlier
  session for this skier (so **Same as last time** is offered).
- Skiing at the home venue (Today's location resets to home each morning).
- Today's Skiing Conditions are not yet saved today (they reset daily).

### Path

| # | Screen | Taps | Fields |
|---|---|---|---|
| 1 | `/` · Today | **Today's Skiing Conditions** fold (1) · **Save today's conditions** (1) · **Start a new wax session** (1) | Optional, pre-filled: Snow temperature, Snowball test, Snow type, Track |
| 2 | `/plan/draft?c=…` · Plan a wax session | **Same as last time** (1) · **RECOMMEND** (1) | All choices filled by Same as last time |

**Totals (best case):** 2 screens · **5 taps** · 0 required fields typed
(4 pre-filled condition fields, 3 plan choices filled by Same as last time).

**Without Same as last time** (first plan for this skier, or a different
pair): pair pull-down (2), Recreational/Race (1), Glide wax type (2),
RECOMMEND (1) → **9 taps**, 3 required fields. Classic with no saved pair
(e.g. "Other" skier): Classic (1) + Grip type (2) instead of the pair.

### Branches

- **Another venue today:** Location fold (1), country/province filters
  (optional, 2 each), venue row (1) → +2 taps; the forecast then reloads.
- **Another skier:** "Waxing for … Change" (1), pick a photo (1) → +2 taps.
- **Expert:** the link is **What would the app suggest?** at the very bottom
  of Today; same counts.
- **Named wax box:** Wax box pull-down (2) is optional on the skis screen.
- **Changing conditions after the plan:** **← Change conditions** →
  `/plan/start`, a second form with venue, Date, Start, Out for, then the
  snow fold and its own submit.

### Friction

- **Today's conditions must be re-saved every day**, even when the forecast
  estimate is accepted unchanged: two taps every morning before the main
  button wakes up, and the greyed button looks broken until then.
- **Glide wax type has no default**, though "Let the app choose" is the
  first option and the one most people want: two taps every time.
- **The recommendation is long and folded in places.** Glide and grip picks,
  "Also fits", "Options to buy", "Take along", folded "How to do it" sections,
  "Missing from your box". On a phone the grip layer is well below the fold;
  there is no glide/grip summary at the top.
- **Two "Change" ideas on one screen:** "← Change conditions" (leaves the
  page) and the folded choices' **Change** (reopens in place).
- **The saved-plan note says "After skiing, Today asks how it went"**
  (`src/app/(app)/plan/[id]/save-plan.tsx`), but Today only shows a count
  line linking to My Sessions.

---

## 3a. Log a waxing session through the plan (Wax, Ski, Rate)

### Preconditions and assumptions

- Starts from a recommendation (end of job 2). Guided waxer, classic, rates
  straight after skiing.
- The page is `/session/[id]` throughout; the stage strip (Wax · Ski · Rate)
  changes in place. The clock also moves a session on: 3 hours after its
  start time it is at Rate even without a tap (`SKI_HOURS`,
  `src/lib/history/stage.ts`).

### Path

| # | Screen | Taps | Fields |
|---|---|---|---|
| 1 | `/plan/draft` (from job 2) | **Use this plan** (1) | – |
| 2 | `/session/[id]?saved=plan` · *venue name*, "Waxing now" | Optional: tick steps in **Wax · step by step** (one tap per step; How? folds open for guided) · **I'm Done Waxing** (1, sticky above the tab bar) | Optional: step ticks |
| 3 | `/session/[id]?saved=waxed` · "Out skiing" | **I'm Done Skiing** (1) | – |
| 4 | `/session/[id]?saved=done` · "Skied" | In **How did it go?**: Glide 1–5 (1) · Grip 1–5 (1) · Lasted 1–5 (1) · **Save** (1) | Required: one of Glide, Grip or Kick. Optional: Glide in/out of track, Grip in/out of track, Kick, Lasted, The wax (*Waxed as planned* pre-selected / *I changed something* → a pull-down per layer), The snow (*Not sure* pre-selected / *As forecast* / *Different* → snow temperature, snowball, snow type, track, air temperature, wind), Notes, Strava activity link, Distance, Moving time, Pace + unit, Photos |
| 5 | `/?saved=rated` · Today | Optional: **Rate the next one: …** | – |

**Totals:** 3 routes (plan, session, Today) · **7 taps** from the plan
(1 + 1 + 1 + 3 ratings + Save; 6 for skate) · **1 required field** ·
~16 optional fields (+1 tap per step ticked).

### Branches

- **Rate later:** Sessions tab (1) → green card or **Rate it** (1) → the
  session opens at `#rate`; or Today's "*n* sessions are waiting for a
  rating" line (1) → My Sessions (1) → card (1).
- **Coach:** **Copy to other skis** (while waxing) → `/session/[id]/copy`;
  **Done Skiing** for each pair from the Sessions list.
- **Expert:** no step-by-step checklist.

### Friction

- **"Every answer is optional" is not true.** The rating card says so
  (`src/components/session/rate-form.tsx`), but `readRating`
  (`src/lib/history/rate.ts`) refuses a save with no Glide, Grip or Kick:
  "Rate the glide."
- **The "Done" message contradicts the screen.** After I'm Done Skiing the
  banner says "It waits under Unrated sessions on the Session tab until you
  rate it", while the rating form is right below on the same page. The tab is
  called **Sessions** (not "Session"), and "Unrated sessions" is the group for
  *previous days* (`continue-list.tsx`); a session skied today sits under
  "Current sessions" instead.
- **Three "done" buttons in sequence** (Waxing, Skiing, Save) for one wax job;
  a skier who forgets I'm Done Skiing still reaches Rate by the clock, so the
  middle tap mostly duplicates time passing.
- **The rating card is long on a phone:** 3–5 rating rows of five
  44 px buttons each, two track choices, two yes/no groups, notes, Strava
  and three number boxes, then Save at the very bottom.
- **"I changed something" cannot add a layer**; it says to use Edit this
  record in History afterwards, which a guided waxer is not shown while the
  session is under way.

---

## 3b. Record a wax job by hand (`/history/new`)

### Preconditions and assumptions

- Today's location and Today's Skiing Conditions saved today, otherwise the
  button is greyed and `/history/new?record=1` shows "Go to Today".
- Expert (main button). Classic, one glide layer and one grip layer, both
  waxes already in the box; the skier has a pair of that technique.

### Path

| # | Screen | Taps | Fields |
|---|---|---|---|
| 1 | `/` · Today | **Record a wax job** (1) | – |
| 2 | `/history/new?record=1&venue=…` · Record a wax job | When did you ski? **Today** is pre-selected · **Classic** (1) · Skis pull-down (2) · layer 1 (glide, role *Temperature* pre-set, open): Wax pull-down (2) · **+ Grip layer** (1) · Wax pull-down (2) · **Save** (1, sticky) | Required: Technique; Skis (when the skier owns a pair of that technique, `pairMissing`). Pre-filled: Date and time, Venue (folded "When and where"), Recreational. Optional per layer: Role, Method (set from the wax), Iron °C (set from the wax), Passes/Layers, Scraping and brushing, Notes; Glide Finish tags + Finish notes; Actual Conditions on the day (snow temp, air temp, humidity, new snow, snowball, sky, track, wind, debris); race: Event, Distance, Result |
| 3 | `/plan?saved=recorded` · My Sessions | – | – |

**Totals:** 3 screens · **10 taps** (skate, glide only: 6) · **2 required
fields** · ~25 optional fields. Rating happens later on the session page
(job 3a, steps 3–4): +2 taps to reach it from the Sessions tab.

### Branches

- **Guided waxer:** the link is **Record a missing wax job**, the last thing
  on Today, and hidden while today's conditions are missing.
- **An earlier day:** **Yesterday** or **Earlier…** (1, then a day pull-down
  2) and Morning/Afternoon; no Today conditions needed; Save opens How did it
  go?. While Today is blocked, **Record a wax job from an earlier day** is
  the way in.
- **Wax for a future ski** (`?later=1`): no venue or conditions; Save →
  Sessions; later **Skied today** on the session gives it a day.
- **Wax not in the box:** **+ Add a wax to the list** under the layer →
  search the catalogue or quick add (maker, name, type).
- **Skied again without re-waxing:** **Record on skis previously waxed** →
  `/carry` → tap the pair (1): 2 taps, a session made at once.

### Friction

- **A wax job with no wax can be saved.** An empty layer row is skipped
  silently (`readLayers`, `src/lib/history/input.ts`), and nothing requires
  one layer, so Save with no wax succeeds.
- **The guided path to this form is the smallest link on Today**, and is
  hidden exactly when a guided waxer is most likely to look for it (before the
  conditions are saved).
- **Three ways to say "record":** Record a wax job, Record a missing wax job,
  Record on skis previously waxed, plus Wax for a future ski, all on Today.
  The difference between them is only explained on the next screen.
- **Each layer is a pull-down of the whole box** with no search; a large box
  is a long native list on iPhone.
- **Save sends the user to My Sessions, not to the session just saved**, so
  checking what was recorded is one more tap.

---

## 4. Add waxes and tools to the wax box, and make a named box

### Assumptions

- Five waxes found on the shared list in one search; one wax not on the list
  (new brand); 5 tools; one named box ("Race box") holding 4 waxes.

### Path

| # | Screen | Taps | Fields |
|---|---|---|---|
| 1 | Tab bar → `/wax-box` · Wax box (Waxes) | **Wax box** tab (1) · **Add a wax** (1) | – |
| 2 | `/wax-box/add` · Add a wax | Optional kind chip **All / Glide / Grip / Cleaners** (1, reloads) · type, **Search** (1) · tick 5 (5) · **Add 5 waxes to my box** (1) | Search text; ticks |
| 3 | `/wax-box?added=…` | **Add a wax** again (1) | – |
| 4 | `/wax-box/add` (foot: "Add a new wax not on the list") | What is it? **Glide wax** (1) · Brand (type) · *How does … rate its waxes?* **By air temperature** (1, new brand only) · Name (type) · Type pull-down (2) · **Add to wax box** (1) | Required: What is it, Brand, Name, Type, temperature basis (new brand only). Optional: printed range (from/to), snow range, old-snow ranges, Iron temperature, Snow types, Snow humidity, Fluoro, How much is left? (Full pre-set), Used as, Form, Notes, Photo |
| 5 | `/wax-box?added=…` | **Tools** segment (1) | – |
| 6 | `/wax-box/tools` · Wax box (Tools) | Tick 5 (5); optional Condition… pull-down each (2) | Ticks |
| 7 | `/wax-box` | **Waxes** segment (1) · **My wax boxes** fold (1) · type a name · **Add a box** (1) | Required: box name |
| 8 | per wax: group fold (1) → `/wax-box/[id]` (1) · In boxes: **Race box** tick (1) · back (1) | ×4 waxes = 16 | – |

**Totals:** ~7 screens (+4 wax pages) · **≈45 taps** (catalogue waxes 9,
typed wax 6, tools 6, box 3, filling the box 16, navigation 5) · required:
1 search, 5 for the typed wax, 1 box name · ~15 optional fields on the typed
wax.

### Friction

- **Filling a named box is one wax at a time from each wax's own page**
  (named-boxes.tsx says "Put a wax in a box from its own page"): four taps per
  wax, and every Wax box group starts folded on each visit, so the fold is
  opened again each time.
- **Search needs the Search button**; it is a plain GET form with no live
  results, and each kind chip reloads the page.
- **The new-wax form says "Only the brand, name and type are needed"**, but
  a new brand also requires "How does … rate its waxes?" (air or snow), which
  most people do not know.
- **Tools save on tick with no Save button**, while waxes need an Add
  button and skis a Save: three save models in one area.
- **Tools are a long fixed checklist** (scrapers, brushes, roto brushes,
  irons, cork, bench) with no way to hide what does not apply.

---

## 5. Coach: organization, skiers, trip, then wax for many skiers

### Assumptions

- Organization of 12 skiers pasted from a spreadsheet (first name, last
  name, group, Feedback OK, classic or skate). A 2-day race trip. iPad
  landscape (≥ 640 px), so the grids show; under 640 px they become one-skier
  forms / cards.
- Wax jobs: one glide wax for everyone, copied down; grip only for classic.

### Path

| # | Screen | Taps | Fields |
|---|---|---|---|
| 1 | `/` · Today | Account icon (1) | – |
| 2 | `/account` · Account | **Organizations** row under Settings (1) | – |
| 3 | `/account/organizations` · Organizations | **+ New organization** (1) | – |
| 4 | `/account/organizations/new` · New organization | Type (Club pre-set) · **Save** (1) | Required: Name. Optional: Type, City, Contact name/email/phone, Notes |
| 5 | `/account/organizations/[id]?saved=new` · *org name* | **+ Add new skiers as a spreadsheet** (1) | – |
| 6 | `/account/organizations/[id]/add` · Add skiers to *org* | Paste the block into the first cell (1) · answer any name clash per row · **Save 12 skiers** (1) · **Done** (1) | Required per row: First name. Optional: Last name, Group, Role, Email, Phone, Feedback OK, Classic or skate, Notes |
| 7 | `/account/organizations/[id]` | **Trips and races** (1) | – |
| 8 | `/trips?org=…` · Trips and races | **+ New trip or race** (1) | – |
| 9 | `/trips/new?org=…` · New trip or race | **Race** (1) · End date (1) · Venue pull-down (2) · **Save** (1) | Required: Name, First day (today pre-set). Optional: End date, Venue, Organization (pre-set), Notes |
| 10 | `/trips/[id]?saved=new` · *trip name* | "+ Add from an organization" is open: Who pull-down (2) · **Add them** (1) · **+ Record wax jobs as a spreadsheet** (1) | Required: Who |
| 11 | `/trips/[id]/jobs/new` · Record wax jobs | Day (pre-set), **Morning**/**Afternoon** (1), Venue (pre-set from trip) · type glide wax in row 1 and pick the suggestion (1) · **Tick all** (1) · **Copy "…" to ticked rows** (1) · grip wax for each classic skier (~6 × 1) · **Save 12 wax jobs** (1) | Required per row: a wax (an empty row is skipped), Skis (pre-set when the skier has one pair; otherwise Classic/Skate). Required once: Venue. Optional: Top coat, Waxed by, Notes, Skip |

**Totals:** 11 screens · **≈33 taps** · required: org name, 12 first names
(pasted), trip name, Who, venue, one wax per row · many optional.

### Before the grid is useful: skis

The skier grid creates **skiers only, no skis**. For the wax grid to put each
job on a pair (and for History and the Skis chart), each skier needs a pair
added one at a time: `/wax-box/skis/new` (or the skier's page → Skis): Owner
pull-down (2), Name, Classic/Skate (1), Maker (2), Grip type (2, classic),
**Save skis** (1) ≈ **8 taps per skier, ≈ 96 taps for 12**. Without pairs the
grid offers Classic/Skate per row and saves jobs on no pair.

### Branches

- **Phone (< 640 px):** the skier grid becomes "Save and add another" one
  skier at a time; the wax grid becomes a card per skier, and **Copy to ticked
  rows / Tick all are hidden** (`max-sm:hidden`), so every card is typed.
- **Skiers already on the account:** "+ Add skiers already on your account"
  ticks; trips also offer "+ Add skiers one by one".
- **Waxing a squad the same way from a plan:** a single plan → session →
  **Copy to other skis** → tick pairs, instead of the grid.

### Friction

- **No skis from the quick-entry grid**; adding 12 pairs is the longest part
  of the whole job and has no bulk path.
- **Organizations are three levels deep** (Today → Account icon → Settings →
  Organizations), and **trips live under the Sessions tab**; the two halves
  of one coach job start in unrelated places.
- **The wax grid gives no suggestion.** A coach who wants the app's pick must
  run a plan separately and type its wax names into the grid.
- **The add-skiers page is still the narrow column** (`max-w-xl`) though its
  comment says "Wide on purpose: the grid has nine columns"
  (`src/app/(app)/account/organizations/[id]/add/page.tsx`), so most columns
  scroll sideways even on an iPad.
- **No wax box per trip.** Named boxes exist for plans, but neither the trip
  nor the wax grid has a box picker; the grid suggests from the whole box.

---

## 6. Feedback request, and a skier answers without signing in

### Preconditions

- The skier's "May be asked for feedback on a wax job, by link" is ticked
  (grid column "Feedback OK", or the skier's page → **Contact and feedback
  (optional)** fold). Otherwise the card links to the skier's page.
- The job is for one of the account's skiers (never the holder's own skis),
  waxed, and past the Wax stage.

### Single job

| # | Screen | Taps | Fields |
|---|---|---|---|
| 1 | Sessions or History or a trip → `/session/[id]` | Open the session (2–3 from a tab) | – |
| 2 | `/session/[id]`, **Skier feedback** card | **Request feedback** (1) · **Share** (1) → share sheet (outside) — or **Copy link** (1) — or **QR code** (1) | – |

**Totals:** 1–2 screens · **4–5 taps** in the app · 0 fields.

### A day's links from a trip

| # | Screen | Taps | Fields |
|---|---|---|---|
| 1 | `/trips/[id]` | **Ask the skiers for feedback** (1) | – |
| 2 | `/trips/[id]/feedback` · Skier feedback | Day chip (1) · optional organization chip (1) · **Make links for 12 skiers** (1) · per skier **Share** (1) + share sheet (outside) | – |

**Totals:** 2 screens · **3 taps + 1 per skier** (15 for 12 skiers, plus 12
trips through the share sheet) · 0 fields. Reaching the trip: Sessions tab →
Trips and races → trip (3).

### The skier

| # | Screen | Taps | Fields |
|---|---|---|---|
| 1 | `/feedback/[token]` · "Hi *first name*, how did your skis go?" | **How was the glide?** 1–5 (1) · **How was the grip?** 1–5 (1, classic with grip wax only) · **Send** (1) | Required: Glide; Grip when shown. Optional: Anything to add? |
| 2 | Same page | "Thank you, *name*!" | – |

**Totals:** 1 screen · **2–3 taps** · 1–2 required, 1 optional. Opt-out
("stop asking") is two taps at the foot.

### Friction

- **Links go out one skier at a time.** After "Make links" each skier still
  needs Share and a contact chosen in the share sheet; there is no email or
  group send (email is "to come").
- **A link made on a preview points at the preview**, which skiers cannot
  open (Vercel sign-in); nothing on the screen warns of this.
- **Consent is a hidden tick.** On the skier's page it sits inside a folded
  "Contact and feedback (optional)", and the card's text names it slightly
  differently ("May be asked for feedback").
- **The skier page has no "what is this?" line** for someone who has never
  heard of the app beyond the organization's name and logo; 1–5 has words
  under each number, which helps.
- **An expired or used link** says to "Ask whoever waxed your skis for a new
  one"; fine, but there is no way back to that person from the page.

---

## 7. Find a past session in History using filters

### Assumptions

- The session was **rated** (History lists only rated sessions). It was at a
  known venue, classic, last season.

### Path

| # | Screen | Taps | Fields |
|---|---|---|---|
| 1 | Tab bar → `/history` · History | **History** tab (1) · optional skier photo (1) · **Filter** fold (1) | – |
| 2 | Filter fold | Period: last season (1) · Venue tick (1) · Technique: Classic (1) · **Apply Filter** (1) | All optional: Days similar to today, Period, Organization, Waxed by, Technique, Race or recreational, Venue, Skis, Snow temperature from/to, Snow type, Snow humidity, Air humidity, Brand used, Glide rating, Grip rating, Kick, Search notes, events and waxes |
| 3 | `/history?…` | Tap the row in the chart (1) | – |
| 4 | `/history/[id]` | – | – |

**Totals:** 2 routes (History, the session) · **7 taps** · 0 required ·
19 optional filter groups.

### Friction

- **An unrated session is not in History** at all; it is on the Sessions
  tab. A user looking for "last Saturday's wax" that was never rated finds
  nothing and no hint where it went.
- **Period defaults to This season**, so an earlier season is hidden until
  the fold is opened; the folded line does say "· This season".
- **A phone held upright is asked to turn sideways** to read the chart
  (`portrait:max-sm`, `history-chart.tsx`).
- **The filter fold is a single long form** of 19 groups; Apply Filter is at
  its foot, below the search box.

---

## 8. Find and watch a Learn video

### Path

| # | Screen | Taps | Fields |
|---|---|---|---|
| 1 | Tab bar → `/learn` · Learn (opens on Notes) | **Learn** tab (1) · **Videos** (1) | – |
| 2 | `/learn?tab=videos` | Optional topic chip (1) or Classic/Skate (1) or search + **Search** (1) · tap the video (1) | Optional: search |
| 3 | `/learn/[id]` · *video title* | Play in the embedded player (1) | – |

**Totals:** 3 screens · **4 taps** (5 with a topic) · 0 required, 1 optional.
"Open in YouTube" is offered under the player.

### Friction

- **Learn opens on Notes**, the user's own notes (empty for a new user), not
  on Videos; videos are one tap further.
- **No warning without signal.** The page embeds YouTube; on a wax-room
  phone with no connection the player is simply blank.
- **For a non-admin with no videos** the tab says "coming soon"; there is no
  link from a plan's How? step to a related video.

---

## Summary

| Job | Screens | Taps | Required fields |
|---|---|---|---|
| 1. Sign up → first recommendation (guided, classic) | 11 | 37 (+2 email) | 14 |
| 2. Today's recommendation (returning; Same as last time / full) | 2 | 5 / 9 | 0 / 3 |
| 3a. Log via plan: Use this plan → Wax → Ski → Rate | 3 | 7 | 1 |
| 3b. Record a wax job by hand (classic, 2 layers) | 3 | 10 | 2 |
| 4. Waxes (5 listed + 1 typed), 5 tools, a named box of 4 | ~7 (+4) | ≈45 | 7 |
| 5. Coach: org + 12 skiers + trip + wax grid (skis not counted) | 11 | ≈33 (+≈96 for 12 pairs of skis) | ≈17 |
| 6. Feedback: single job / day of 12 / skier's answer | 2 / 2 / 1 | 5 / 15 / 3 | 0 / 0 / 1–2 |
| 7. Find a past session with filters | 2 | 7 | 0 |
| 8. Find and watch a Learn video | 3 | 4 | 0 |

---

## After Phase 3: before and after

Task 3.9 of `ux/PLAN.md`. Recounted from the code on 19 December 2026, after
the five Phase 3 layouts and the Part A fixes (`ux/phase3-layouts.md`), with
the same rules and the same assumptions as each job above. The tab bar is now
**Today, Sessions, History, Wax box, Team, Learn**; Team is hidden for an
account that answered "My own skis" on the welcome screen.

| Job | Screens before → after | Taps before → after | Required fields before → after |
|---|---|---|---|
| 1. Sign up → first recommendation (guided, classic) | 11 → 11 | 37 → 37 | 14 → 15 |
| 2. Today's recommendation (returning; last time / another pair) | 2 → 2 | 5 / 9 → **3 / 5** | 0 / 3 → 0 / 1 |
| 3a. Log via plan: Start waxing → Wax → Ski → Rate | 3 → 3 | 7 → 7 | 1 → 1 |
| 3b. Record a wax job by hand (classic, 2 layers) | 3 → 3 | 10 → 10 | 2 → 3 |
| 4. Waxes (5 listed + 1 typed), 5 tools, a named box of 4 | ~7 (+4) → ~6 | ≈45 → **≈30** | 7 → 7 |
| 5. Coach: org + 12 skiers + trip + wax grid | 11 → 10 | ≈33 → **≈24** | ≈17 → ≈17 |
| 5. … and a pair of skis for each of the 12 | 12 → 1 | ≈96 → **≈4** (one paste) | 12 names → 12 rows, pasted |
| 6. Feedback: single job / day of 12 / skier's answer | 2 / 2 / 1 → same | 5 / 15 / 3 → 5 / **4** / 3 | unchanged |
| 7. Find a past session with filters | 2 → 2 | 7 → 7 | 0 → 0 |
| 8. Find and watch a Learn video | 3 → 3 | 4 → 4 | 0 → 0 |

### What changed in each job

1. **Sign-up.** The same 37 taps, spent differently. The welcome screen
   (3 taps: who you wax for, how much help, Continue) replaces the trip to
   Account to choose how you wax (3 taps), and adds one required answer
   (who you wax for). A skier who waxes their own skis is no longer steered
   to "Add skiers" after the venue: the step is gone for them, and the next
   button is Add your skis. On Today, **Use these** accepts the forecast in
   one tap (it was open the fold, then Save). The first plan still asks for
   the pair, the mode and the glide wax type, as there is no last session to
   fill them from.
2. **Today's recommendation.** **Use these** (1) and **Start a new wax
   session** (1) on Today; the skis screen arrives filled in from last time,
   so **RECOMMEND** (1) is the only tap there. Picking another pair is one
   pull-down more. The answer leads with the glide wax and, on classic, the
   grip wax, large, with the reasons folded under each.
3. **Logging.**
   - 3a has the same 7 taps. **Log what I used** is a second way from the
     plan: one pull-down per layer, already set to the suggested wax, then
     Save, and the session opens on Ski. Without a swap it is the same 7
     taps with no waxing steps in between; each swap adds 2. What was
     suggested and what was used both stay on record.
   - 3b now needs at least one wax before Save (Part A), which is the extra
     required field: a wax job with no wax could be saved before.
4. **Wax box.** The search is on Wax box itself and follows typing; each
   shared wax is a row with a large **+**, one tap each (5 taps for the five,
   where the Add a wax page took 8). Filling a named box is its chip, then a
   **+** on each wax (5 taps for four waxes, where each wax's own page took
   16). The typed-in wax, the tools and making the box are unchanged.
5. **Coach.**
   - The **Team** tab replaces Today → Account → Organizations (−1 tap), and
     trips are in the same place.
   - On the wax jobs grid, **Suggest for everyone** fills every row's glide
     and grip in one tap: about 11 taps of picking and copying became 3
     (Morning, Suggest for everyone, Save). The trip bar keeps the trip, the
     wax box and the day in view.
   - Skis come from the organization's page as a spreadsheet: **+ Add skis as
     a spreadsheet**, paste, Save. About 96 taps for 12 pairs became about 4.
   - On a phone, **Same wax for ticked skiers** gives a glide and a grip wax
     to every ticked row at once; Copy to ticked rows now shows on a phone
     too.
6. **Feedback.** **Copy all links** puts one line per skier on the
   clipboard, so the day's 12 links go into the team chat in one paste
   instead of 12 trips through the share sheet. Reaching the trip is Team →
   the trip (2 taps, it was 3). The skier's page was already one screen with
   large buttons; "Below par" now fits on one line.
7. **History** has the same taps; one line now points to Sessions for wax
   jobs not rated yet.
8. **Learn** is unchanged.

### Friction from the lists above, now fixed

- Getting started's "Next →" pointing at the optional skiers step (job 1).
- Today's conditions needing the fold opened and saved each morning (jobs 1
  and 2): **Use these** is one tap.
- "Step 2 of 2" and two headings on the planner (job 1).
- Nothing pre-filled on the skis screen, and no glide/grip summary at the top
  of the plan (job 2).
- "Every answer is optional" on the rating card, and the "Done" note naming a
  tab instead of the form below it (job 3a).
- A wax job saved with no wax (job 3b).
- Named boxes filled one wax page at a time, and search needing a button
  (job 4).
- Organizations three levels deep and trips under Sessions; no skis grid; no
  suggestion and no box picker on the wax grid; Copy hidden on a phone
  (job 5).
- Feedback links sent one skier at a time (job 6).

### Still open

- Seven setup stops before the first recommendation (job 1); the first plan
  still asks for every choice.
- The Venues list has no search; Maker is a required pull-down with no
  "Don't know" (job 1).
- Three "done" taps for one wax job, and a long rating card on a phone
  (job 3a).
- Each layer on Record a wax job is a pull-down of the whole box (job 3b).
- Tools are a long fixed checklist that saves on each tick (job 4).
- A feedback link made on a preview points at the preview (job 6).
- Learn opens on Notes rather than Videos (job 8).
