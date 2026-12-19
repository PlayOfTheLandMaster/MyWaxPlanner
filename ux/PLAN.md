# UX Improvement Plan: My Wax Planner

The owner's plan, given on 13 December 2026. Checkboxes are ticked as tasks are done.

## Instructions for Claude Code

This plan improves the user experience of **My Wax Planner** (mywaxplanner.com). Run it **after** the code cleanup and the Supabase advisor fixes are done.

- Work through the phases in order. Finish one phase before you start the next.
- At the end of each phase, stop, summarize what you found or changed in plain language, and wait for my approval.
- Make changes in small, separate commits so each one can be reviewed and undone on its own.
- Do not change the recommendation logic, the data models or the Supabase schema without my approval.
- Keep findings and progress in `ux/` (create it if needed). Tick the checkboxes in this file as tasks are done.
- I am not an expert coder, so explain things simply.

### Who uses this app and where

Design every decision around these facts:

- **Two kinds of user:**
  1. **Individual skier** (intermediate to elite): waxes their own skis.
  2. **Wax technician / coach / club / shop**: waxes for many skiers, organized by organization, trip and wax box.
- **The usual setting is cold, outdoors or in a wax room:** gloves or cold fingers, bright snow glare, weak or no mobile signal, phone held in one hand, often in a hurry before a race or a tour.
- **Third kind of user:** skiers giving feedback through the no-login link, who may never have seen the app before.
- **Future direction:** a paid subscription (Stripe), and an app that looks and feels native on iOS and Android.

---

## Phase 1: Audit the current app

- [x] 1.1 Install Playwright if needed. Screenshot every screen at **phone (390px)** and **desktop (1440px)** widths, signed in as a test user with realistic data (several skis, wax boxes, an organization with 10+ skiers, a trip, and waxing history). Save them to `ux/screenshots/before/`.
- [x] 1.2 Map these key jobs and count the screens, taps and fields for each one. Record them in `ux/flows.md`:
  1. New user signs up and gets their **first useful recommendation**.
  2. Get a glide and grip recommendation for **today's conditions** at a venue.
  3. **Log a waxing session** (what was applied, to which skis, for which skier).
  4. Add waxes and tools to **inventory / a wax box**.
  5. Coach: set up a **trip** with skiers and a wax box, then wax for **many skiers** (including the quick-entry form).
  6. Send a **feedback request**, and a skier **completes it** from the link without logging in.
  7. Find a past session in **waxing history** using filters.
  8. Find and watch a **Learn** video.
- [x] 1.3 Review every screen for:
  - consistent buttons, colours, spacing and fonts
  - clear, plain wax terminology (explain jargon such as "kick zone", "klister" or "base binder" in a tooltip or a short note the first time it appears)
  - dead ends and missing next steps
  - missing loading, error and empty states
  - clutter and too many choices on one screen
  - things that are hard to use with gloves or one hand
  - places that need a signal but give no warning when there isn't one
- [x] 1.4 Write `ux/audit.md` with all problems ranked by **impact** (high/medium/low) and **effort** (small/medium/large), with high-impact, small-effort items first.

**Stop and report.**

---

## Phase 2: Make the app consistent and native-feeling

- [x] 2.1 Use one component library throughout (shadcn/ui with Tailwind unless the app already uses another). List and merge any near-duplicate buttons, cards, inputs, modals and forms.
- [x] 2.2 Set one spacing scale, colour palette and type scale. Choose colours that stay readable in **bright outdoor light** (strong contrast), and support dark mode for early-morning wax rooms.
- [x] 2.3 Mobile navigation: use a **bottom tab bar** on phones with 4–5 main sections (for example Recommend, Wax, Inventory, History, More), like a native app. Keep the desktop navigation suitable for wider screens.
- [x] 2.4 Use mobile-native patterns: bottom sheets instead of centred pop-ups, pull-to-refresh where it makes sense, and large sticky buttons for the main action at the bottom of the screen.
- [x] 2.5 Add a `## UI Rules` section to `CLAUDE.md` describing the components, colours, spacing, navigation and patterns to use on every new screen.

**Stop and report.**

---

## Phase 3: Simplify the main flows

- [x] 3.1 **Recommendation flow:** get a skier from opening the app to a recommendation in as few taps as possible.
  - Remember the last venue, skier and ski, and pre-fill them.
  - Pull current conditions automatically where possible; let the user correct them rather than type them all in.
  - Show the answer clearly first (glide and grip, from my own inventory), with the reasoning and alternatives one tap away.
  - Make **recreational vs race day** an obvious, simple switch.
- [x] 3.2 **Logging a session:** one tap to "Log what I used", starting from the recommendation and pre-filled from it. Editing should be quick; avoid making people type.
- [x] 3.3 **Coach / multi-skier flow:** make the spreadsheet-style quick entry fast on a phone *and* on a laptop. Make it easy to copy a session to several skiers, and keep the current skier, trip and wax box clearly visible at all times so nobody waxes the wrong skis.
- [x] 3.4 **Inventory / wax boxes:** quick add with search of known products; scanning a barcode only if it's cheap to build. Discontinued waxes should be clearly marked but not in the way.
- [x] 3.5 **Feedback link (no login):** make it work perfectly for a first-time skier on a phone. It should take under 30 seconds: one screen, big rating buttons for glide and grip, an optional comment and a clear "thanks" message. No account prompts.
- [x] 3.6 **Empty states:** every empty screen (no skis, no inventory, no history, no trips) should explain in one line what goes there and give one button to add the first item.
- [x] 3.7 **First run:** after sign-up, ask one question ("I wax my own skis" / "I wax for a team, club or shop") and set up the app to match, showing or hiding the organization and trip features accordingly.
- [x] 3.8 **Settings:** keep them to simple on/off toggles grouped by topic, with a one-line explanation of each.
- [x] 3.9 Update `ux/flows.md` with the new tap and field counts (before vs after).

**Note:** Before you rework any screen heavily, describe the proposed layout first so I can mock up options in Claude before you build it.

**Stop and report.**

---

## Phase 4: Outdoor-ready, mobile and accessibility

- [ ] 4.1 Make tap targets at least **48×48px** (larger than the usual 44px, for gloves), with enough space between them to avoid mis-taps.
- [ ] 4.2 Body text at least 16px; key numbers (temperatures, wax names) larger and bold.
- [ ] 4.3 **Weak signal:** show a clear message when offline, keep recently viewed recommendations, inventory and the current trip readable offline, and never lose a half-entered session (save drafts locally and sync when back online).
- [ ] 4.4 Make it an installable **PWA** (app icon, splash screen, opens full-screen from the home screen), as a step toward the iOS and Android apps.
- [ ] 4.5 Run Lighthouse (accessibility, performance, best practices, PWA) on the main pages at mobile settings. Fix the issues it flags (contrast, labels, keyboard focus) and record the before/after scores in `ux/lighthouse.md`.

**Stop and report.**

---

## Phase 5: Prepare for real-user testing and paid plans

- [ ] 5.1 Write `ux/user-test.md` with short test tasks for **three testers**: one individual skier, one coach or wax tech, and one skier who only uses the feedback link. Leave space for me to note where each one hesitates or gets stuck.
- [ ] 5.2 Set up Vercel Web Analytics (or PostHog if I approve it) to track where users drop off in the recommendation, logging and feedback flows.
- [ ] 5.3 Add a small "Send feedback" option in the More/Settings menu that goes to me.
- [ ] 5.4 **Paid plans (planning only — build nothing yet):** list which features could be free and which paid (for example multiple wax boxes, organizations, feedback requests), and suggest where an upgrade prompt would feel helpful rather than annoying. Write this in `ux/pricing-ux.md`.
- [ ] 5.5 Take new screenshots of every screen into `ux/screenshots/after/`.

**Stop and report.** I will run the user tests and bring back the notes.

---

## Phase 6: Make UX review routine

- [ ] 6.1 Create a skill at `.claude/skills/ux-review/SKILL.md` that repeats the Phase 1 audit (screenshots plus the checklist, including the glove, glare and weak-signal checks) on any screen I name, and checks it against the UI Rules in `CLAUDE.md`.
- [ ] 6.2 Add to `CLAUDE.md`: "Run /ux-review after building or changing any screen."

**Done.** Summarize the overall improvements, with before/after tap counts for the key flows.
