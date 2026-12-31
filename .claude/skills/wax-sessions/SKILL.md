---
name: wax-sessions
description: "A wax session from start to finish: Today's buttons, the planner and its skis screen, planning for a later day, Record a wax job, drafts, the session page, rating, waxed-for-a-future-ski, later days on the same wax (/carry), Strava and pace. Load when touching Today, /plan, /history/new, /session, /carry, lib/plan/, lib/history/stage, carry, draft or pace."
---

# Planning, recording and rating a wax job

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
  neither shows nor changes them. The suggestions read them (`trackBoost`, the `suggestions` skill).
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
