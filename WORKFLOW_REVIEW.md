# My Wax Planner: workflow review

A review of the app's main journeys from a user's point of view. Written on
7 December 2026 from the code on `main` (after the redesign, PR #198). No code
was changed for it. Quick wins 1 to 7 have since been done (#200), and 8 to 10 (#202); the
findings below describe the app as it was before them.

Each journey lists:

- the steps;
- where someone could get stuck;
- missing empty, error or loading states;
- clicks that could go;
- data the app asks for and never uses.

Next to each finding is the file it comes from, for whoever makes the change.
The prioritised list of enhancements is at the end.

---

## Problems that affect every screen

These come up on every journey, so they are listed once here.

1. **No error page and no "not found" page.** The app has no `error.tsx`,
   `not-found.tsx` or `global-error.tsx`. When something fails to load (the
   wax box, venues, insights, adding a wax from the shared list), the screen
   is Next.js's plain error page. A link to a session, wax or pair of skis
   that no longer exists shows a bare "404" with no way back. Installed on
   the iPad, the app has no back button or address bar, so those pages are
   a dead end until it is closed and reopened.
2. **Some failures look like "you have nothing".** Some screens do not check
   whether the database answered, and show their empty message instead:
   - the Sessions tab says "No sessions under way" when its query failed
     (`components/session/continue-list.tsx:31`);
   - Today's setup steps ask you to add skis or waxes you already have when
     a count failed (`(app)/page.tsx:83-95`);
   - History's filter pull-downs and saved filters come up empty (`history/page.tsx:103-107`);
   - Account's invitation list looks empty (`account/page.tsx:226-228`).

   Someone who sees "nothing saved" may think their data is gone, as the owner
   did on an empty /carry before it said why.
3. **Some buttons give no sign that they were tapped.** The app's own rule
   is that a button that waits on the server says so and takes no more taps.
   `ConfirmDelete`, the location list and the forms follow it. These plain
   form buttons do not:
   - **/carry:** Undo, the "Today: day 1" card, and every pair card.
     These *create sessions*, so a double tap can make two
     (`carry/page.tsx:191, 207, 240`).
   - **Wax box:** a wax's "How much is left?" buttons, Remove from wax box,
     and Add on a search result.
   - **Venues:** Make home, Hide, Show again.
   - **Account:** the guided or expert buttons, and Sign out.
   - **Learn:** Delete on a video.
   - **Skis:** Delete on a pair, and Delete on a skier.
4. **Some saves fail with no message.** `setAmount` (a wax's amount) and
   `hideVenue` return nothing when the database refuses, so the tap seems to
   do nothing.

---

## 1. First sign-up

**Steps**

1. The admin adds the address on Account → Invitations and sends the link
   (Copy link). Nothing is emailed by the app.
2. The new skier opens the link (`www.mywaxplanner.com`), chooses Sign up,
   and enters their email and a password (8 or more characters).
3. Supabase emails a confirmation link. They open it and are signed in.
4. Today shows the setup checklist:
   - guided or expert;
   - a venue;
   - skiers (optional);
   - skis;
   - waxes;
   - tools (optional for an expert).
5. Each step opens its own screen and returns to Today.

**Where someone could get stuck**

- **There is no "Forgot password?"** Nothing in the app sends a reset email
  or sets a new password. A skier who forgets theirs has to ask the admin,
  and the admin has no screen for it either. This is the biggest gap in the
  sign-up journey.
- ~~An address not on the invitation list gets a general error.~~
  *Correction:* it already got a plain "not on the list" message
  (`NOT_INVITED`, `lib/invites/email.ts`); this finding was wrong.
- **The confirmation email's sender was not named.** It comes from
  `noreply@mywaxplanner.com` (through Resend), and the first emails from a
  new domain can land in spam. The sign-up screen should say an email is on
  its way, from which address, and where else to look. *(Done, #202.)*
- **A link that has expired or already been used** already suggested signing
  in or creating the account again; it now also says why it may have failed
  and that the same address gets a new link. *(Done, #202.)*
- **The setup checklist asks for a lot before the first useful screen.**
  Guided or expert, then a venue, skis, waxes and tools. The waxes step
  alone is one form per wax (see journey 5). Nothing says how long setup
  takes, or that the app can suggest something with only part of it done.

**Missing states**

- The sign-in form itself is good: "One moment…" while it waits, and a
  spoken error (`role=alert`).
- There is no page for a signed-in user whose profile has not loaded. A
  failure there is the generic error page.

**Clicks that could go**

- Guided or expert is a step on its own. It could be the first question on
  the first venue screen, or have a sensible default (guided) with a note
  saying it can be changed in Account.

**Data collected and not used**

- None at sign-up itself.

---

## 2. Adding a skier

**Steps**

1. Account → Skiers → Add a skier.
2. Enter the first name, last initial, notes, and optionally:
   - a birth year and month;
   - a weight in kg.
3. Optionally add a photo.
4. Save stays on the page, so a team can be added one after another.
5. Pick whose skis are being waxed with the photo row on Today ("Waxing for").

**Where someone could get stuck**

- **Nothing says why birth year, month and weight are asked.** They read as
  if they change the suggestions; they do not (below). A parent may stop at
  a child's weight and wonder who sees it.
- **After Save the form stays filled with the skier just added**, or empty,
  but there is no "Added Anna E." with a link to their page. A coach adding
  a team cannot easily tell which were saved.
- **The account holder is a skier too** (`mePhoto`), but that is only clear
  once you see yourself in the picker.

**Missing states**

- Skier detail calls `notFound()` (default 404, see "every screen" 1).
- Delete on a skier has no "Deleting…" state.

**Clicks that could go**

- Adding a pair of skis for a new skier means going to Wax box → Skis
  afterwards. An "Add their skis" link after saving a skier would save a trip.

**Data collected and not used**

| Field | Where it is used | Note |
|---|---|---|
| Birth year and month | Only as text (`describeBody`) | Not in suggestions, rules or insights |
| Weight (kg) | Only as text | Could guide grip wax or kick zone, but does not |
| Skier notes | Shown on the skier's page | Fine as a note; just say so |

Either label these as "for your own notes" or start using them (for example,
weight with the grip zone length).

---

## 3. Getting a wax recommendation

**Steps**

1. **Today:** check Location (top of the panel), see the temperature band.
2. **Today:** open Skiing Conditions, answer the snow questions, Save.
   Until then **Start a new wax session** is greyed with the reason under it.
3. Tap **Start a new wax session** (guided) or **What would the app
   suggest?** (expert). The planner skips its first screen because the
   conditions are saved and opens "Step 2 of 2: your skis".
4. Choose all of the following:
   - a pair of skis (or Classic or Skate if the skier has none);
   - the grip type for classic;
   - Recreational or Race;
   - the glide wax type.

   RECOMMEND stays greyed until all are chosen, naming what is left.
5. Tap **RECOMMEND**. The choices fold into one line and the suggestions
   appear, each with its reasons.
6. Tap **Use this plan**. The session opens on Wax · step by step.

**Where someone could get stuck**

- **No suggestion, or a poor one, without saying why.** The app picks only
  from the skier's own box. When the box has nothing in range for a layer,
  the result says little about *what to buy* or that the shared list has
  candidates. "Nothing in your box fits −12 °C; these 3 shared waxes do"
  would turn a dead end into a next step.
- **The temperature the suggestion used is easy to miss.** Waxes are matched
  on air temperature unless the skier measured the snow. A skier who typed
  a snow temperature equal to the estimate has, as far as the app knows, not
  measured it. The result could say which temperature it matched on and why.
- **Four choices, every time, with nothing remembered.** The owner chose
  "nothing pre-filled", and that stays. But a skier who always skis the same
  pair, Recreational, with hard wax, makes the same four taps every session.
  "Same as last time" as one tap would keep the choice deliberate.
- **The fold after RECOMMEND is good.** Change re-opens the choices without
  losing the results.

**Missing states**

- Plan start shows "Loading the forecast…" at the right height. Good.
- The weather service refusing the server is handled by asking from the
  device (`DeviceForecast`). Good.
- plan/[id] for a removed plan calls `notFound()` (default 404).

**Clicks that could go**

- An expert's **What would the app suggest?** is the last link on Today,
  and hidden until conditions are saved. That is by the owner's choice.
  Nothing to change, but it is the one entry point an expert has to scroll
  for.
- Use this plan, then the session's first screen, is one more step than
  needed when the skier is about to wax at once. That is fine; it is the
  confirmation.

**Data collected and not used**

- **Track and sky** (the conditions questions): used in Compare and shown on
  the session, but **not by the suggestions**. Track condition (glazed,
  soft, fresh) is something a waxer weighs.
- **Wind**: shown and exported only. Different also asks for it at rating.
- **`snow_temp_estimated`**: shown only. The engine reads Today's own mark
  instead, which is correct; the stored flag is never read back.

---

## 4. Logging a waxing session

There are four ways in, by the owner's design:

| Way in | When |
|---|---|
| A planned session (journey 3) | Waxing now, with suggestions |
| **Record a missing wax job** | Waxing already done, waxes entered by hand |
| **Wax for a future ski** | Waxed now, skied on an unknown later day |
| **Record on skis previously waxed** (/carry) | Skiing again on old wax |

**Steps for a planned session**

1. Wax · step by step: tick steps (with How? for each technique).
2. **I'm Done Waxing**: the session moves to Ski.
3. Go skiing. **I'm Done Skiing** (or open it from the Sessions tab).
4. Rate stage: photos and **How did it go?**. Optionally:
   - I changed something;
   - Different (snow, air and wind).
5. **Save**, which goes to Today. The session is now in History.

**Steps for Record a wax job**

1. It waits for Today's location and conditions (greyed with the reason).
2. Fill in the form (about 30 fields): date, time, skis, each layer's wax and
   iron temperature, finish steps, notes. A draft is kept in the browser.
3. Save: the forecast is worked out on the server. It opens in Sessions,
   at Ski.
4. Rate it later as above.

**Where someone could get stuck**

- **Record a wax job is a long form.** About 30 fields, of which a typical
  job needs six or seven. The layer sections are the heart; date, time, notes
  and finish could fold shut until wanted. The draft keeps typing safe, which
  is good.
- **The difference between the four ways in has to be learned.** The owner
  has worked hard on the wording, and the one-line explanations under the
  buttons are the right fix. A first-time user still meets four buttons on
  Today. A small "Which one?" fold, or a line under the heading, could help.
- **Rating is the only thing that moves a session into History.** A session
  skied and never rated stays on the Sessions tab, green, indefinitely.
  Nothing reminds the skier. A gentle line on Today ("2 sessions are waiting
  for a rating") would close the loop. The insights depend on ratings.
- **/carry refuses a pair that was re-waxed or has a session today.** That
  is correct, and it explains itself.

**Missing states**

- **Sessions tab:** a failed query reads as "No sessions under way" (see
  "every screen" 2). This is the most likely place for a skier to think a
  session was lost.
- **/carry:** the main list is checked, but the "Waxed for a future ski" and
  "Picked today" sections disappear silently when their queries fail
  (`carry/page.tsx:70-123`).
- **/carry buttons create sessions with no pending state**, so a double tap
  can make two (see "every screen" 3).
- **History:** empty and "no match" messages are good, and a failed list
  says so. Insights throws to the generic error page.
- **The session form** shows "Saving…" and its errors. Good.

**Clicks that could go**

- After rating, Save goes to Today. A skier rating several pairs from one
  day goes Today, then Sessions, then the next one, for each. "Rate the next
  one" on the saved screen, when another is waiting, would save two taps per
  pair.
- **Copy to other skis** makes one session per pair. Good. It is hidden once
  waxed, so a skier who forgets has to wax-again or record. Fine as designed.

**Data collected and not used**

| Field | Asked where | Used by |
|---|---|---|
| Wind (km/h) | Conditions, Different | Display and export only |
| Debris | Conditions | Display and export only |
| Durability (km, hours) | Rating | Display and export only, not insights |
| Event distance (km) | Session | Display and export only |
| Kick feel | Rating | History filter, Compare, export, but not the suggestions |
| Finish notes, notes | Form | Display and export (fine, they are notes) |

**Durability** is the strongest case. A skier tells the app how long a wax
lasted, and the app never uses it. "Lasted 25 km on average" next to a wax
in suggestions or insights would make that question worth answering.
**Kick feel** is the second: the suggestions use the glide and grip ratings
but not whether the kick slipped or stuck.

---

## 5. Managing inventory (waxes, skis, tools)

**Steps: waxes**

1. Wax box → Add a wax.
2. Either search ("Find a wax you've added before"), filter by All, Glide,
   Grip or Cleaners, and tap Add on a result...
3. ...or fill in "Add a new wax not on the list": brand, name and type
   needed, temperature ranges, iron temperature, form and a photo (about 22
   fields).
4. On a wax's page: How much is left?, a photo, notes, your own snow
   range and iron temperature, Save and return to my wax box.

**Steps: skis**

1. Wax box → Skis (List or Chart; the skier row filters).
2. **+ Add a pair of skis**, or from the wax job form and the planner.
3. Fill in name, maker, model, technique, grind, base, flex, length, grip
   zone and notes.

**Steps: tools**

1. Wax box → Tools: tick the tools you own, with sub-type and size.

**Where someone could get stuck**

- **The search heading hides the shared list.** "Find a wax you've added
  before" also searches the shared list of about 240 waxes from the makers.
  A new user with an empty box reads the heading, thinks it is not for them,
  and types every wax by hand into the 22-field form. **This is the single
  biggest time-waster found in this review.** It should say something like
  "Find your wax in the shared list" (`wax-box/add/page.tsx:93`).
- **One wax at a time.** Each Add returns to the box, so adding 15 waxes from
  the shared list is 15 searches and 15 round trips. Ticking several results
  and adding them together would make setup minutes instead of half an hour.
- **Add on a search result has no pending state** and, if it fails, throws
  to the generic error page (`wax-box/actions.ts:63`).
- **Running low is shown, but nothing acts on it.** The amount left is used
  by the engine (an empty wax is skipped), which is good. A shopping list
  ("these are low") exists as Running low; it could be offered on Today when
  a suggested wax is nearly gone.
- **The Tools list has no empty message** if the tool list is empty, only
  "0 of 0 ticked". Unlikely, since the list is built in.

**Missing states**

- Wax box: the empty message says what to do. Good. A failure is the generic
  error page (`loadBox` throws).
- Wax detail, ski detail: `notFound()` (default 404).
- Wax amount buttons, Remove from wax box, Delete a pair: no pending state;
  the amount fails silently.
- **Venues** (also inventory, in a sense): no message when there are none of
  your own and none shared, just the Add a venue button
  (`venues/page.tsx:56`). Make home, Hide and Show again have no pending
  state; Hide fails silently.

**Clicks that could go**

- Wax detail's Save and return to my wax box is right. Adding a wax from the
  shared list could land on the box with the new wax highlighted (it does,
  `bg-active`). Good.
- Skis: maker and model could be suggested from pairs already entered.

**Data collected and not used**

| Field | Used by | Note |
|---|---|---|
| Ski base material | Echoed back only | Could matter for cleaning steps |
| Ski flex | Echoed back only | Relevant to grip zone and kick wax |
| Ski model, length | Display and the chart | Fine as records |
| Ski notes | Echoed back only | Fine as notes |
| **Tool condition** | Echoed back only | A worn or broken tool still counts as owned in the suggestions |
| Wax notes | Echoed back only | Fine as notes |

**Tool condition is the one to fix:** a skier marks the iron "broken" and
the next plan still says "iron it in". Either the engine should treat a
broken tool as missing, or the field should go.

---

## Enhancements, in priority order

### Quick wins (small changes, a day or less each)

1. **Done (#200).** **Rename the search heading on Add a wax** to say it searches the shared
   list ("Find your wax in the shared list of 240"). Biggest time saving for
   the least change. `wax-box/add/page.tsx:93`.
2. **Done (#200).** **Add `error.tsx` and `not-found.tsx`** in the app's style: what went
   wrong in plain words, a Try again button, and a link to Today. Fixes every
   dead end at once, which matters most in the installed app.
3. **Done (#200).** **Make failures look like failures.** Check the `error` on the Sessions
   tab, Today's setup counts, /carry's sections, History's filters and
   Account's invitations, and say "Could not load…, try again" instead of
   the empty message.
4. **Done (#200).** **Pending state on every button that waits**, starting with /carry's
   three (they create sessions). The `ConfirmDelete` pattern
   (`useFormStatus`) is already in the app to copy.
5. **Done (#200).** **Say something when a save fails**: `setAmount` and `hideVenue`.
6. **Done (#200), for "Needs replacing"; Worn still counts.** **Treat a tool marked broken or worn out as missing** in the suggestions,
   or remove the condition field.
7. **Done (#200).** **Explain birth year, month and weight** on the skier form ("for your own
   records; not used in suggestions"), or make them clearly optional.
8. **Done (#202).** **An empty message on Venues** when there are none.
9. **Done (#202).** **Sign-up wording:** say an email is on its way and from
   whom; give "That link did not work" a clearer next step. (The uninvited
   address already had its own message.)
10. **Done (#202).** **"Waiting for a rating" line on Today** when sessions
    are skied and unrated, linking to the Sessions tab.

### Medium (a few days each)

11. **Done (#205).** **Forgot password.** A "Forgot password?" link on sign-in, Supabase's
    reset email, and a page to set a new one. Without it, a forgotten
    password needs the admin and the database.
12. **Done (#205).** **Add several waxes at once** from the shared list: tick results, then
    one Add button. Turns setup from 15 round trips into one.
13. **Done (#206).** **Say what to buy when the box has nothing in range**: suggest shared
    waxes that would fit, marked as not in your box.
14. **Done (#206).** **Fold the optional parts of Record a wax job** (notes, finish, time) so
    the form opens as the layers and Save.
15. **Done (#207).** **"Rate the next one"** after saving a rating when another session is
    waiting.
16. **Done (#206).** **Say which temperature the suggestion matched on** (air, or the snow
    you measured) on the results.

### Bigger features (a week or more, and a decision by the owner first)

17. **Done (#208).** **Use durability in suggestions and insights.** "Lasted 25 km on average"
    beside a wax, and a nudge to re-wax sooner when a wax wears fast.
18. **Done (#208).** **Use kick feel in the grip suggestions**: a grip wax that slipped at a
    temperature is marked down there, as a low grip rating already is.
19. **Done as advice lines (#208).** **Use track and sky in the suggestions**: glazed or icy track and sun on
    the snow are things an experienced waxer weighs. Needs rules data first.
20. **Parked (the owner, 7 December).** **Use ski flex and skier weight for the grip zone and kick wax.** A stiff
    ski for a light skier needs a different kick approach. Needs the owner's
    and an expert's input on the rules.
21. **Done (#209).** **"Same as last time"** on the planner's skis screen: one tap that fills
    the last session's four choices, kept as a deliberate choice rather than
    a pre-fill.
22. **A shopping list from Running low and the suggestions**: what to buy
    before the next cold spell. **Done (#210)**, as the owner chose from a
    drawing: the box's Low and Empty waxes only, on its own screen under Wax box.

---

## What is already good

So that a change does not undo it:

- Drafts in the browser on the wax job form: nothing typed is lost.
- The planner skips its first screen when Today's conditions are saved, and
  RECOMMEND names what is left to choose.
- Every list has a helpful empty message, and /carry explains why it is
  empty.
- The forecast falls back to the skier's device when the server is refused.
- Refused saves on Add a wax scroll into view.
- `ConfirmDelete`, the location list and every `useActionState` form say what
  they are doing while they wait.
- Loading placeholders exist on every main area; none is blank.
