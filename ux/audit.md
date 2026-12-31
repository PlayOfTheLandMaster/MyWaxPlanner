# UX audit: My Wax Planner (Phase 1)

13 December 2026. No app code was changed for this audit.

## How it was done

- **Screenshots:** every screen (54 of them) at phone width (390 px) and desktop width (1440 px), in
  `ux/screenshots/before/phone/` and `ux/screenshots/before/desktop/`. `notes.txt` beside them lists each page's
  address, its answer and a rough count of small tap targets. *(Deleted on 31 December 2026, once the project was
  done; they are still in the repository's history.)*
- **Test data:** a private copy of the database, run on the coding machine, with no connection to the live
  one. It holds a coach account (Sam K.) with:
  - a club of 12 skiers in two groups and 21 pairs of skis;
  - 24 waxes in two named wax boxes, and 13 tools;
  - a race trip (yesterday to the day after tomorrow) and a camp;
  - 26 rated wax jobs over five weeks, 3 sessions under way today, and feedback links, one of them answered.
- **Two limits of the test copy:**
  - The weather service cannot be reached from the coding machine, so the weather on screen is made up (a
    plausible −8 °C day).
  - The sessions under way were made directly in the database, not through the planner. So they have no saved
    plan, and their pages show no "Wax · step by step" list. The real screens have one.
- **Tap counts** for the eight jobs are in `ux/flows.md`, traced through the code.
- **What was checked:** every page loaded with no server error and no script error, and no page scrolls
  sideways at 390 px.

## What the plan asks for that the app already has

Several Phase 2 and 4 items exist already. Building them again would be wasted work, so they are listed first.

| Plan item | Already there |
|---|---|
| 2.3 Bottom tab bar on phones | Yes: Today, Sessions, History, Wax box, Learn. But desktop uses the same phone layout (see H3). |
| 2.2 One colour, type and spacing system; dark mode | Yes: colour tokens with light and dark values in `globals.css`, Barlow headings, one panel style for lists. |
| 2.4 Large sticky main button | Yes on the session page (I'm Done Waxing) and Record a wax job (Save). Not on the planner or the trip grid. |
| 1.3 Jargon explained | Partly: a How? under each waxing step, a Glossary tab, and help under Snow type. Words on other screens are not linked to the glossary. |
| 3.1 Pre-fill and conditions pulled automatically | Partly: the forecast fills in by itself, and "Same as last time" fills the skis screen. |
| 3.5 Feedback link | Mostly: one screen, big 1–5 buttons, an optional comment, no sign-in. |
| 4.4 Installable app | Yes: icon, splash colour, opens full-screen. There is no offline support at all (see H1). |
| 4.1 Tap targets | Every control is at least 44 px, a rule already in CLAUDE.md. The plan's 48 px is stricter. |

## Where the plan conflicts with your earlier decisions

These need your word before Phase 2 or 3 touches them:

1. **2.1 shadcn/ui.** The app has no component library. It uses its own small set of components on Tailwind
   (`panel`, `SubmitButton`, `ConfirmDelete` and others). Switching to shadcn would mean rewriting most
   screens, and would risk the choices you made in the December redesign. I suggest tidying the components it
   has instead, and writing the rules down (2.5).
2. **3.1 "Remember the last ski and pre-fill it."** In November you decided that nothing on the skis screen is
   pre-filled, and that RECOMMEND waits for every choice. "Same as last time" is the one-tap exception. Pre-filling
   by default would reverse that decision.
3. **4.1 48 px tap targets.** The current rule is 44 px. Moving to 48 is fine for gloves, but it touches every
   screen and makes lists longer.
4. **3.7 First-run question.** "How you wax" (Guide me / I know what I'm doing) is already asked. A second
   question (my own skis / a team) would sit beside it. It fits, but the two need to read as one step.

## Problems, ranked

Impact: **H** high, **M** medium, **L** low. Effort: **S** small (hours), **M** medium (a day or two), **L** large
(a week or more). High-impact, small-effort items come first.

### High impact, small effort

| # | Problem | Where | Effort |
|---|---|---|---|
| H1 | **No signal, no warning.** Nothing tells the skier they are offline. A tap simply hangs, then shows the error screen. A short "You're offline" bar would explain the hang. Keeping screens readable offline is H7. | Every screen | S |
| H2 | **The rating card says "Every answer is optional", but Save refuses without a Glide (or Grip or kick) rating.** The skier only finds out after pressing Save. | Session page, How did it go? (`rate-form.tsx`, `rate.ts`) | S |
| H3 | **Desktop is a phone column with the phone tab bar.** At 1440 px everything sits in a 540 px strip with the tab bar at the foot of the screen. Only the charts and the trip grid break out to the full width. A side menu above tablet width, and a wider column for forms and lists, would fix it. | All screens at desktop width | M |
| H4 | **Getting started points individual skiers at "Add skiers you wax for"** as the highlighted next step, before skis and waxes. | Today's setup checklist (`lib/setup/steps.ts`) | S |
| H5 | **On a phone, History shows 15 skier photos before any session.** For a coach the list starts below the first screen. A pull-down or one row that scrolls sideways would fit the same picker in one line. The same is true on the Skis page. | History, Compare, Wax box → Skis | S |
| H6 | **A wax job can be saved with no wax in it.** Empty layer rows are skipped and nothing asks for one. | Record a wax job | S |

### High impact, medium or large effort

| # | Problem | Where | Effort |
|---|---|---|---|
| H7 | **Nothing works offline.** There is no service worker, so a weak signal at the venue means a blank page. Today's plan, the session page (waxing steps) and the wax box should stay readable once opened. A half-typed Record a wax job is already kept on the device. | Whole app | L |
| H8 | **The coach's wax grid on a phone is 12 long cards to fill one by one** (the screenshot runs to 13,800 px). "Copy to ticked rows" and "Tick all" are hidden on phones, and the grid suggests no wax and has no wax-box choice. The wax box is the one thing a coach most wants to be sure of. | Trip → Record wax jobs | M |
| H9 | **No quick way to give 12 skiers their skis.** The skiers grid makes skiers but no skis. Each pair takes about 8 taps on its own form, about 96 taps for a team. | Organization → Add skiers | M |
| H10 | **Coach features start in two unrelated places.** Organizations are under Account → Settings; trips are under the Sessions tab. A coach has no single "team" place. | Navigation | M |
| H11 | **Today's main button is grey every morning until Today's Skiing Conditions are opened and saved**, even when the forecast is accepted unchanged. One "Use the forecast" tap on the card would end the most common hold-up. | Today | S–M |

### Medium impact

| # | Problem | Where | Effort |
|---|---|---|---|
| M1 | **"Waxing for" wraps onto two lines on a phone** ("Waxing / for") beside the photo and Change. | Today | S |
| M2 | **The back link's label follows the trail, so it can name an odd place.** Account's back link read "← How to use" in the test. | Account and others (`BackLink`) | S |
| M3 | **Feedback links go out one skier at a time** (Share or Copy, per skier). A day of 12 skiers is about 15 taps plus a message each. A "Copy all links as a list", to paste into a team chat, would cut that to one. | Trip → Feedback | S |
| M4 | **Filling a named wax box is one wax at a time from each wax's page** (about 4 taps each), and every group starts folded. | Wax box | M |
| M5 | **Three ways to save on three similar screens:** a wax saves with Add, a pair of skis with Save, a tool on each tick. | Wax box tabs | S |
| M6 | **History lists rated sessions only, and says nothing about the rest.** A skier looking for today's job finds nothing. One line pointing to Sessions would explain it. | History | S |
| M7 | **The skis screen says "Step 2 of 2" when step 1 was skipped,** and its heading differs from step 1's ("Plan a wax session" against "Plan a guided wax session"). | Planner | S |
| M8 | **After "I'm Done Skiing" the note says the session "waits under Unrated sessions on the Session tab",** while the rating form is right below it. That group is only for previous days, and the tab is called Sessions. | Session page | S |
| M9 | **Venues has no search,** unlike Today's location picker. | Venues | S |
| M10 | **Learn opens on Notes, not Videos;** a video that will not load shows a blank box. | Learn | S |
| M11 | **The full-page edit form has 37 small targets on a phone** (layer rows, pull-downs, number boxes close together). It works, but is hard with gloves. | Edit this record, Record a wax job | M |
| M12 | **The Add a wax search lists results as rows with small tick boxes** (89 small targets with "swix" typed). Making the whole row the tap target would help gloved hands. | Add a wax | S |

### Lower impact

| # | Problem | Where | Effort |
|---|---|---|---|
| L1 | **Jargon is explained only where waxing happens.** "Kick", "binder", "klister" and "top coat" on the plan, the wax box and the grid have no link to the glossary. | Plan, Wax box | M |
| L2 | **Contrast on the photo background:** grey helper text sits on the pale snow photo outside cards ("Change it any time…" on Account, the Today date). It is readable indoors, but weak in glare. | Several | S |
| L3 | **The feedback page's "Below par" wraps onto two lines** at 390 px, so the 2 button reads differently from the others. | Feedback link | S |
| L4 | **The trip page has 12 small targets** (skier chips and links). | Trip | S |

## Suggested order

1. Phase 2 should start with **H3** (a desktop layout) and the written UI rules, not a new component library.
2. Then fix the small, high-impact items **H1, H2, H4, H5 and H6** together, in one short pull request.
3. Phase 3's coach work should take **H8, H9 and H10** together, as they are one job.
4. Phase 4 has to take on **H7** (offline), the largest and most valuable item for use outdoors.

## Corrections

- **M13 was wrong and has been removed.** The trip grid's Save on a phone is already in a bar fixed to the foot
  of the screen; a full-page screenshot draws fixed bars where they sat when it started, which looked like Save
  at the top.
