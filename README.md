# My Wax Planner

A brand-neutral cross-country ski waxing planner: glide and grip recommendations from your own wax box, plus a filterable waxing history.

Stack: Next.js (App Router) + Supabase + Vercel.

The full product spec is in [docs/xc-wax-app-spec.md](docs/xc-wax-app-spec.md). Build it phase by phase using the build prompts in the spec's last section.

## What is built so far

**Sign-up by invitation.** Only email addresses on the invitation list can create an account. The rule lives in the database: a trigger on `auth.users` (`require_signup_invite`, migration `20261206000000_signup_invites.sql`) refuses any other address, so it holds even for a sign-up sent straight to Supabase with the public key. Admins (rows in `app_admins`) manage the list from the **Invitations** card on Account: add an address with an optional note, see who has joined, remove one not yet used. The card shows the sign-up link (https://www.mywaxplanner.com) with a **Copy link** button to send to the person invited; they tap **New here? Create an account** with the address added. **The app sends no invitation email**: adding an address only allows it, so the admin sends the link themselves (a message or an email). A refused sign-up gets a plain sentence rather than Supabase's "Database error saving new user" (`src/lib/invites/email.ts`, tested). Existing accounts are untouched.

**Getting started.** A new account sees a checklist on Today: **Choose how you wax**, **Pick a home venue**, **Add skiers you wax for** (optional), **Add your skis**, **Add your waxes**, **Tick the tools you own** (optional for experts). Once a step is done, its own page shows the same checklist with the step ticked and the next one as the button, and each says the list can be added to later; when every required step is done the checklist goes for good (`src/lib/setup/`, tested; `components/setup-checklist.tsx`, `components/setup-next.tsx`). Checklist links carry `?start=` so a page knows it was opened from the list. With setup done, Today prompts when the skier picked has no skis of their own ("Anna E. has no skis yet").

**Guided or expert** (`profiles.waxing_style`, migration `20261205000000_waxing_style.sql`; `src/lib/profile/style.ts`). Asked once, changeable on Account under **How you wax**; unset counts as guided. Today shows it under the title, beside who is waxing ("Anna S." or "Waxing for Emma"), as a **Guided mode** or **Expert mode** pill that leads to Account. The app uses two names for its two ways in, everywhere:

- **Plan a wax session:** the app suggests waxes for the conditions (the plan and recommendation below). Today's main button for a guided waxer (**Start a wax session**), and **What would the app suggest?** for an expert. Both open the planner (`/plan/start`), headed **Plan a guided wax session** for a guided waxer and **Plan a wax session** for an expert, with the button **Apply the above to start a guided session**. When Today's Skiing Conditions are saved for that venue and day, the planner skips that first screen and opens straight on the skis, with Today's check over the forecast for the next two hours (`draftFromWindow`, built into Today's button by `PlanLink`); **← Change conditions** there brings the first screen back, whose top link is always **← Today** (it once followed the trail and pointed back at the skis screen, a loop). Every wax session starts on Today.
- **Record a wax job:** you enter the waxes yourself (`/history/new?record=1`). Today's main button for an expert, with **What would the app suggest?** underneath; for a guided waxer, **Record a missing wax job**, the last link on Today, below Start a wax session and Record on skis previously waxed (the owner's wording and place; it was "Already waxed? Record a wax job", just under the main button). The form is set to now, the skier picked and Today's venue (the home venue from the Session tab). Its **Forecast at time of session** card follows the date, time and venue as they are changed (`history/record-form.tsx` asks `recordForecast` again); on Save the server works the forecast out once more for what was saved and stores it as the session's forecast (`src/lib/history/record.ts`, tested). The weather service covers about three months back to six days ahead (`past_days` up to 92); outside that the card says **No forecast for that date** and none is saved. Under the Skis list, **+ Add a pair of skis to the list** (also on plan step 2): name, technique, grip type and maker, saved for whoever the session is for and picked (`components/add-ski-inline.tsx`). The form keeps an unsaved draft in the browser while it is filled in (`lib/history/draft.ts`, tested): leave and come back the same day and it is restored, with **Start over**; Save and Cancel clear it. It is restored only once a job is really started (a wax on a layer, a finish step or something typed: `worthRestoring`), because a stray tap once made every visit say "restored" while My Sessions was empty; its note says the job isn't in My Sessions until Save. Under a layer's wax list, **+ Add a wax to the list**: search the shared catalogue and your own waxes and tap **Add & use**, or add a new wax by maker, name and type; either goes into your wax box and is picked for the layer (`history/add-layer-wax.tsx`, `lib/wax-box/create.ts`, shared with Add a wax). "Just type the name for this job" keeps a one-off wax out of the box. Each wax job recorded here is new; a past session's own **Wax the same way again** opens it copied (skis, layers and finish). A recorded wax job counts as already waxed (`waxed_at` is set), so Save goes to the Sessions tab ("Wax job saved. It's under Current sessions…") with the session ready to ski; the form asks no rating (that is the rating step, after skiing). Today lists no sessions: they are all on the Sessions tab. For an expert, and for any session without a plan, session pages drop wax-along and the step-by-step list, and "The plan" reads "Your waxes" (just "Waxes" once waxed).

**Copy to other skis** (`/session/[id]/copy`): a coach waxing a squad the same way. Every pair of the same technique, grouped by skier, with Tick all and a per-skier All. Each ticked pair gets its own planned session with the same layers, finish, venue and forecast: at the same time when the source is planned, for now when it is finished. Ratings and results stay behind (`src/lib/history/copy.ts`, tested). The copies land under Current sessions.

**Skis** can be deleted straight from the Skis list (one tap asks, a second deletes; `components/confirm-delete.tsx`, shared with planned sessions). **Back links:** every page has one, the four tabs included: to the page you came from, else Today (`src/lib/nav/trail.ts`).

**Your name:** creating an account asks for a first name and the initial of your last name, so two people called Anna show as "Anna S." and "Anna K.". The name is shown wherever the app used to say "Me": the skier picker, the banners, whose skis, History's filters, Compare and the spreadsheet (`src/lib/profile/name.ts`, tested). It is stored in `profiles.first_name` and `profiles.last_initial`, filled in from the sign-up form by `handle_new_user()` (migration `20261202000000_user_names.sql`, which also split older accounts' optional display name). It can be changed on Account. An account with no name yet still says "Me", and Today asks for one. Skiers are added the same way, first name and last initial, and saved as one name ("Anna S."), so two skiers called Anna can be told apart; an older skier keeps their name until it is next edited. Choosing who you are waxing for is one line on every screen, Today included ("For Anna S. · Change"); **Change** opens the picker in place. On Today, tapping the photo beside "Waxing for" opens it too. Up to six skiers, each has a button; a coach with a bigger squad gets their own name, the skier picked now and the most recently picked as buttons, plus a search for everyone else (`src/lib/skiers/quick.ts`, tested). Recent picks are remembered on the device. Saving a skier's details, or Your Preferences, returns to the page it was opened from (`BackField` and `safeBack` in `src/lib/nav/trail.ts`, tested). **Photos:** each skier, and the account holder, can have a photo (a skier's page in Account; Your Preferences for yourself), shown round (70 px in the picker and on the Skis page, 50 px in the banner, on Today and in Account) with the name under it wherever a skier is named or picked: the picker, the banner at the top of screens, Today's "Waxing for", the Skis page's owners and the Account list (`components/skier-avatar.tsx`). With no photo, a person's outline; "Everyone" is a group outline. In the private `skier-photos` bucket under the account's own folder (`<user>/<skier id or me>/<file>`, migration `20261229000000`).

**Learn from history** (phase 3):

- **Download as spreadsheet** on History (`/history/export`): the sessions the list shows, with the same filters and sort (`src/lib/history/query.ts` builds both), as a CSV file that opens in Numbers, Google Sheets or Excel. One row per session: date and time in your own time zone, skier, technique, skis, venue, event and result, snow and air temperature, snow type and humidity, the glide and grip waxes by layer, the ratings and the notes (`src/lib/history/csv.ts`, tested). Temperatures stay numbers so they sort and chart; text a spreadsheet would run as a formula is defused.
- **Share a summary** on a finished session (`/session/[id]/share`): date, venue (and event, distance and result on race days), conditions (debris included), the glide and grip waxes by layer, and the ratings, with your notes only if you tick **Include my notes**. Skier names and skis are never included (`src/lib/history/share.ts`, tested). **Share picture** makes a 1080 × 1350 PNG (`/session/[id]/share/image`, drawn with `next/og`) and hands it to the iPad's share sheet for Facebook, Messages or Photos; **Save as PDF** prints just the summary, on white paper whatever the screen's theme. The picture is made for the signed-in owner only; nothing becomes public.
- **Compare sessions** (`/history/compare`): tick two to four sessions and see them side by side: when and where, conditions, the glide and grip waxes lined up by layer, and how it went. Rows where the sessions differ are shaded and bold (`src/lib/history/compare.ts`, tested). Notes are not compared; each session's page has them. The table has a fixed layout: the row names keep their column and every session gets an equal share, with a minimum width per session, so on a phone it scrolls sideways while the row names stay put (`components/history/compare-table.tsx`). The picker is a plain form, so the choice lives in the address (`?ids=…`). History's list opens with **Show Past Sessions** and closes with **Hide Past Sessions**.
- **Insights** (`/history/insights`), for the skier picked on Today, glide or grip: how each wax rated across snow temperatures (a track per wax with one dot per session, the rating written in the dot and shaded darker for a better one, with a table view), your best wax in each temperature band, and the waxes you use most (`src/lib/history/insights.ts`, tested). The charts are plain SVG and HTML, with no chart library; the rating colours are one blue in five steps, checked for colour-blind readers in light and dark mode (`--rate-1` … `--rate-5` in `globals.css`). Charts appear after three rated sessions with a snow temperature.

**Session flow** — planning and logging are one session:

- **The Sessions tab** (`/plan`, titled My Sessions) only lists sessions under way: nothing starts there (planning and Record a wax job are on Today). It shows **Current sessions** (planned for today or later, with what comes next) and **Unrated sessions** (marked done skiing, or planned on an earlier day, and not rated yet; `done_at`, migration `20261203000000_session_done.sql`), each with Delete. "Today" is the reader's own: the browser writes its time zone to a `tz` cookie (`ReaderZone`) and the server reads it (`src/lib/reader-zone.ts`, grouping in `src/lib/history/groups.ts`, tested). History is for looking back, and lists **rated sessions only** (`status = completed`, set by the rating; `historyQuery`, so the spreadsheet too): a session under way, or skied and not rated, is on Sessions until rated. History has no Status filter or "In Progress" tag. "Log a session" is gone from History and Today.
- **Nothing is saved until "Use this plan".** Step 1's conditions travel to step 2 in the address (`src/lib/plan/draft.ts`, checked again on the way in), and "Use this plan" saves the conditions, the recommendation and the session together. Older plan links that point at saved conditions still work.
- **One session page** (`/session/[id]`, the same page as `/history/[id]`): a Plan ✓ · Wax · Ski · Rate strip (`src/lib/history/stage.ts`), the plan with why each layer was picked, the steps as a tick-off checklist (ticks saved on the session, so every device agrees), and the **How did it go?** card built in — folded away before skiing. A rated session shows how it went, with **Edit this record** and **Wax the same way again** under it. A session under way has **I'm Done Skiing** (while skiing) right under its header card, **Copy to other skis** below the forecast fold, and, for an expert, **Edit this record** at the foot (a guided waxer edits only once it is rated); **Wax the same way again** is only on a rated session, since there is nothing to repeat until the wax has been skied. The step-by-step **Wax** checklist shows only while waxing (gone once waxed, and on every later day on the same wax), and **Glide Finish** starts folded. `/history/[id]/rate` now forwards to the session page.
- **Skiing on a wax job again, without re-waxing** (`carryOver`, `lib/history/carry.ts`, migration `20261242000000`): **Record on skis previously waxed** on Today, which opens `/carry`: every skier's pairs waxed in the last 10 days, grouped by skier (the account holder first), each pair's latest wax job with its waxes, the day it would be and any re-wax advice; a pair with a session today, rated or not, is left out, the pill says which day today would be ("Today: day 3"), and when that leaves the list empty it says the pairs already have today's session, on the Sessions tab, and the pairs wait for Today's Skiing Conditions (`carryGroups`) or **Skied on this wax again, not re-waxed** on a finished session's page (not on a session from today, not once the pair has been re-waxed since, and when the pair already has a session today it opens that one instead). It makes a new session for today with the same waxes and skis, today's forecast and snow check, counted as waxed, linked to the original wax job (`carried_from`) and numbered (`carry_day`: 2, 3, …; deleting a day renumbers the rest in date order, trigger `wax_sessions_renumber_carry`, migration `20261246000000`). It is skied and rated like any session, and History marks it "Day N, not re-waxed". Insights keeps its charts to freshly waxed days and adds **How each wax held up over the days** (`holdUp`); the app's suggestions leave later days out of a wax's past ratings. Re-waxing is suggested after day 5 or a rating of 2 or less.
- **Rating reads top to bottom, Save last.** It is reached one way: **I'm Done Skiing** (on the session, or Done Skiing on the Sessions tab), then **How did it go?**; there is no "Back already? Rate it" shortcut. Once skied: "Marked done · Undo" under the title, then what was done (waxes, finish, forecast, photos), then **How did it go?** and its one Save. **I changed something** opens a pull-down per layer on the card (kept, a wax from the box, or skipped) and **Different** opens the snow questions from Today's Skiing Conditions there too, plus the air temperature and wind, each starting at the forecast's figure (`readWeatherFix`; an empty box keeps the forecast's); both are saved with the rating, which never leads on to the full form (`rateSession`; adding a layer is Edit this record afterwards). Save always goes back to Today with "Rating saved. The session is in History." (`afterRating`), wherever the session was opened from.
- **Once waxed, the waxes are fixed:** "Waxes - 1 layer applied", with no Change under the layers (I changed something, when rating, is the way to correct them).
- **Wax-along** (`/session/[id]/wax`): the plan's steps one per screen in big text, with **Done — next** ticking each step on the session. A step that says how long to wait ("let it dry 10–15 minutes") offers a countdown timer (`src/lib/history/timer.ts`) that buzzes at zero where the device can. The screen stays awake while it is open, where the browser allows it. **Done waxing** (here or on the session page, with Undo) moves the session to Ski.
- **Planned versus used:** while a session is still at Wax, each layer has **Change** — swap the wax for another from your box, or skip the layer. The page then shows "Planned: …" beside the wax you used and lists skipped layers (`src/lib/history/plan-compare.ts`); the plan itself stays in the session's recommendation.
- Migration `20261130000000_wax_along.sql` adds `wax_steps_done` and `waxed_at` to `wax_sessions`.

**Build prompt 5** — the recommendation:

- **Plan step 2** (`/plan/[conditions]`): pick a pair of skis (or technique and grip type), recreational or race, and a glide wax type, then **RECOMMEND**. Nothing is pre-filled, and RECOMMEND stays dimmed until every choice is made: the pair (Classic or Skate only when the skier has no pair to pick), grip type for classic, recreational or race and the glide wax type; the line under it names what is left. Once it has run, the choices fold into one line above the plan, with **Change** to adjust them and run it again.
- **The engine** (`src/lib/recommend/engine.ts`, pure and tested) reads the `rules` table to decide the layers and wax categories (a recreational glide layer takes block hydrocarbon first, then synthetic and liquid glide, then paste; liquid glide was added in `20261228000000` after a box of liquids got no suggestion), scores every wax on temperature, snow type, humidity, category weight and your own past ratings in similar snow (brand never counts). Temperature is matched on **air** by default: the range printed on the wax against the forecast's air temperature. It is matched on **snow** only when both sides are real: you typed a measured snow temperature into Today's Skiing Conditions (not the forecast's estimate) and the wax has a snow range (a snow-rated brand's label, or your own *Your snow range*). A wax with only a snow range falls back to the estimated snow temperature (`temperatureBasis`, tested). It picks the best from your box, offers up to three better ones from the shared catalogue, and writes the procedure using only tools you own, and for the product picked: a race plan's cleaning step is a hot scrape only with a cleaning wax (base prep), while a liquid cleaner such as Vauhti Clean & Glide is wiped on and left to dry; a liquid glide is wiped on, corked and brushed rather than ironed. A wax its maker makes for roto wool (`products.roto_wool`: Swix's TS Turbo blocks, migration `20261230000000`, and Masterwax's Master Power waxes, `20261240000000`) goes on with the wool roto brush in Swix's own steps (load the brush at about 1500 RPM, run it tip to tail with light pressure, both twice), never ironed, when the skier has ticked a wool roto in Tools (the short-hair one, about 12 mm, for applying; the long-hair one, about 20 mm, if that is all they have); otherwise it goes on the usual way and the brush is named as missing. A **long-hair wool roto** (migration `20261231000000`), a **roto fleece** (`20261232000000`) or the **polishing roto** already in Tools buffs a liquid glide in: applied thin with a felt applicator and dried completely (10–20 minutes), buffed with light to medium pressure at about 1,500–2,000 RPM turning tip to tail, then a nylon brush and a wipe with fiberlene, in place of corking and the horsehair brush (Swix School's roto-fleece sequence, from the owner's research; How? notes it is optional and to keep one brush per wax family). A nylon or horsehair **roto brush** brushes a liquid glide out in place of the hand brush (corked first, or after the buff and before the fiberlene wipe), and the roto finish at the end is then left off, so the wax is never brushed twice; ironed waxes still end with it. The long-hair wool also polishes after a roto-wool wax when the skier has both brushes. The short- and long-hair figures come from the shops' descriptions, the 1500 RPM for applying from Swix. Race plans only use fluoro-free waxes. Classic waxable plans suggest a warmer and a colder kick wax to carry.
- **How? under a waxing step** (`src/lib/recommend/how.ts`, `components/session/step-how.tsx`): what corking in, a horsehair or nylon brush, scraping, ironing, a hot scrape, klister and the rest mean and how to do them, for a skier doing it for the first time. Worked out from the step's own words, so plans saved earlier have it too; a test runs the engine across plans and tools and checks that every technique step has an explanation. Where the advice differs between glide and grip wax, each gets its own: corking in on a glide step says to use a clean cork, not used on grip wax; on a grip-wax step it says to use a cork kept for grip wax. Open from the start for a guided waxer (the plan, the step-by-step list, wax-along) and folded for an expert.
- **Use this plan** stores the recommendation and a planned session in History, linked to the forecast conditions. After skiing, **How did it go?** (from Today or the session) rates it in a few taps and marks it done; a session counts as done once it has any rating.
- Default rules are seeded by `20261119000000_default_rules.sql`; tune them by editing rows.
- *Add a wax* starts with Glide · Grip · Cleaners · Consumables, so the type list is short.

**Build prompt 4** — forecasts for where and when you ski:

- **Venues** (`/venues`): shared venues (the seeded Calgary, Bow Valley and Kananaskis ones, plus any the admin adds: migration `20261215000000_admin_venues_shared.sql` saves an admin's new venue with no owner) and your own, which only you see (place search, "I'm at the venue now", or coordinates), and a home venue. The place search asks OpenStreetMap and GeoNames by name and, when the name is a town or a hill, also looks for ski places within about 40 km of it ("Rossland" finds Black Jack Cross Country Ski Club). OpenStreetMap is asked one request a second, as its usage policy requires, so a search takes several seconds (`searchPlaces` in `src/lib/weather/forecast.ts`).
- **Plan step 1** (`/plan/start`, opened from Today): the venue's hourly forecast for your session window from [Open-Meteo](https://open-meteo.com) at the trail's elevation and in the venue's time zone — never the phone's location — with its air temperature, which most waxes are matched on, and the snow as checked on Today (else the forecast's estimates), saved as the plan's conditions when you tap **Use this plan**. Whether the snow temperature was measured comes from Today's saved conditions.
- **Today**: the location for the day (its card folds shut once a new place is picked), its forecast and **Today's Skiing Conditions** (the snow checked once a day, saved with **Save today's conditions** and used by every wax job there that day; a snow temperature you change from the estimate counts as measured, and only then are waxes with a snow range matched on snow; **Clear today's conditions** goes back to the forecast's estimate, and wax jobs already saved keep theirs), then the buttons that start a wax session or record a wax job. Both are greyed, with the reason under them, until Today's Skiing Conditions are saved, so Start a wax session always opens the planner on the skis. Today lists no sessions: they are on the Sessions tab. **Days similar to today** is the first choice in History's **Filter**: it fills Period, the snow range (within 3 °C of today's forecast), snow humidity and best-glide order, and a second tap puts them back (`history/similar-option.tsx`, `src/lib/history/similar.ts`).
- Open-Meteo is free for non-commercial use without a key; a paid version of the app needs their commercial plan.
- **A forecast is kept for 15 minutes** (`fetchHours`, Next's data cache) and shared by every screen and skier for that venue. Open-Meteo's free service limits each internet address, and Vercel's servers share theirs with many other sites, so asking afresh on every page view was refused ("too many requests", 429). A busy refusal is tried once more after a short pause; if it is refused again, the screen says "The weather service is busy right now. Try again in a minute." It did keep happening, so now **the skier's device asks instead**: when Open-Meteo refuses the server, the screen says "Asking for the forecast from this device…", the browser fetches it from its own internet address, and the server keeps that copy for the account for an hour (`DeviceForecast`, `saveDeviceForecast`, table `device_forecasts`, migration `20261243000000`, private to each account). Every screen and save reads that copy first.

**Build prompt 3** — the waxing history:

- Log, edit, delete and *repeat* sessions: layers from your box (or typed), finish steps in the order tapped (repeats allowed, Undo last and Clear), actual conditions with the snowball test and **Debris** (None, Needles, Leaves, Dirt; `conditions.debris`, migration `20261211000000_debris.sql`), ratings, race details and photos (private `session-photos` bucket).
- Saved in one transaction by the `save_wax_session()` database function, which runs as the signed-in user so Row Level Security applies.
- History list (`/history`) with filters in the address bar, chips, sorting, seasons and saved filters, read from the `wax_session_list` view.

**Build prompt 2** — the Wax box and the tab bar:

- **A five-tab bar** along the bottom: Today, Sessions, History, Wax box, Learn. It slides out of the way while a text box has the keyboard up (the iPad keyboard once left it floating mid-page).
- **Deleting a session from a list:** an X on each card in History and on the Sessions tab, then **Delete** or **Keep** (`ConfirmDelete` with `icon`). An X rather than a swipe: always in sight, and no gesture for a scrolling finger to set off. A session's own page still has Delete this session at the bottom.
- **Wax box** has three sections, switched at the top: **Waxes**, **Tools** and **Skis**.
- **Waxes:** your waxes grouped by Glide, Grip, Cleaners and Consumables (skin care, such as Swix Skin Boost, sits with the skin cleaners under Cleaners and solvents), with anything low or empty gathered under **Running low** at the bottom. Tap a wax to change how much is left (one tap), add notes, edit it, or remove it from the box. **Photo** on a wax's page takes a picture of the container (camera or library), shrunk on the device to about 1200 px and kept in the private `wax-photos` bucket (migration `20261212000000_wax_photos.sql`); it shows as a thumbnail beside the wax on the list, and goes when the wax is removed from the box. A wax you remove stays saved, and **Add a wax → Find a wax you've added before** puts it back without retyping. Waxes from a shared catalogue, if you ever load one, can be found there too, but not edited.
- **A wax's photo, from the camera or the library:** Add a wax and a wax's Photo card each have **Take a photo** (opens the camera straight away) and **Choose a photo** (the library), two inputs because one with `capture` would hide the library (`PhotoPick`). On a computer both open the file picker.
- **Add a wax always answers the tap.** The form checks nothing in the browser (`noValidate`): on an iPhone a failed browser check stopped Add to wax box with no message. The save says what is missing (brand, name, type, a new brand's air-or-snow answer) in a red "Not saved yet" line above the button, scrolled into view, and a number the phone could not read is named there before anything is sent. Temperature boxes open the iPhone keyboard that has a minus key (`type="number"`; the decimal keypad has none), and the example range is written under the boxes, not inside them.
- **A wax's page ends with Save and return to my wax box**: the photo saves as soon as it is picked and the amount on a tap, so the one thing left unsaved can be the notes; the button saves them and goes back to the box (`saveNotes` with `then=box`).
- **Pictures for everyone** on shared waxes: the admin's own photo of a catalogue wax (Picture for everyone, on the wax's page in their box), shown in Add a wax's search results, in every box that has the wax, and on its page, until a skier adds a photo of their own, which always comes first. Never a maker's product photo, which is theirs. Stored in the private `catalogue-photos` bucket as `<products.id>/<file>`; anyone signed in can see them, only an admin can upload, and only `set_catalogue_photo()` (admin, shared wax, that wax's folder) sets `products.photo_path` (migration `20261226000000`).
- **Tools:** the checklist from the spec, grouped as scrapers, hand brushes, roto brushes, irons, cork and fibertex, and bench tools. Tick what you own and, if you like, how worn it is. Waxing plans write their steps for the ticked tools only (a roto brush, for example, replaces the hand brush). Tools are kinds of tool, with no maker: a maker's own line is ticked as the kind it is, so Holmenkol's Speed Brushes are roto brushes (Bronze → brass/steel, Fibre and Nylon → nylon, Rosshaar → horsehair, Speed Fleece → roto fleece, Wool → long-hair wool, Speed Stick → handle and drill).
- **Skis:** add, edit and delete your pairs: the maker (required, `readSki`), name, classic or skate, grip type (classic only), grip zone length (waxable only), model, base, grind, flex and notes. Deleting a pair keeps its waxing history. A known cross-country maker's logo (Fischer, Atomic, Rossignol, Salomon, Madshus, Peltonen and others) shows beside the pair on the list and on its page: the brand typed is matched to the maker's website and the browser loads that site's icon from Google's public favicon service (`src/lib/skis/brand-logo.ts`, tested). Only the maker's website is sent; an unknown brand shows no logo.

**Build prompt 1** — the foundation:

- **Sign in and create an account** (email and password, with Supabase's email confirmation). Every screen except sign-in needs an account.
- **Every table in the spec's Data model**, plus `wax_session_layers` and `wax_session_photos` from the history section, in [`supabase/migrations/`](supabase/migrations/).
- **Row Level Security on every table.** Your skis, wax box, venues, conditions, plans and history are visible only to you. So are any brands and waxes you type in, and your own snow ranges and iron temperatures (`user_snow_ranges`), which change only your own suggestions; the card says so. The shared `tools` and `rules` lists and the shared brand and product catalogue can be read by anyone signed in. The catalogue is filled by migrations (or the seed script); the one thing anyone signed in can change on it is a shared wax's picture, and only an admin (`set_catalogue_photo()`).
- **Wax box, built one wax at a time.** *Add a wax* asks for the brand, name, type, temperature range, fluoro status and how much is left; snow types, humidity, iron temperature and notes are under *More details*. A brand you haven't used before asks once whether it rates by air or snow temperature. The wax box lists your waxes by Glide, Grip, Cleaners and Consumables.
- **Security review, December 2026:** signed-out visitors have no access to any table (the last two leftover grants were removed in `20261244000000`), and every response carries browser security headers set in `next.config.ts`: no framing by other sites, HTTPS only, no file-type guessing, a referrer policy, a permissions policy, and forms that post only to this app. The findings are in the Security summary PDF on Account.
- **A private photo bucket** (`session-photos`) for session photos, where each user can only reach their own folder.
- **The tools catalogue**, filled in from the spec's Tools checklist (28 tools).
- **An optional catalogue loader**, `npm run seed`, for loading a shared list of brands and products from CSV. You don't need it: the wax box works without it.
- **The live shared catalogue is filled by migrations**, one per source, each saying where its figures came from: Vauhti (`20261124000000`, its ranges made air temperatures in `20261128000000`, and five liquids read off the owner's bottles in `20261224000000`), Swix (`20261125000000`, and Skin Cleaner and Skin Boost from the owner's bottles in `20261225000000`), Toko and Rex (`20261126000000`, `20261127000000`), and Skigo (`20261233000000`: 68 glide, grip and cleaning products from its own shop, shopen.skigo.se), Masterwax (`20261240000000`: 42 glide waxes and a cleaner from its 2024/2025 catalogue; its Master Power waxes go on cold with the wool roto, `roto_wool`), Star (`20261241000000`: 76 glide, grip, skin and cleaning products from its own site, starskiwax.com; its NEXT Block waxes go on with the wool roto), Maplus (`20261245000000`: 68 glide, grip, base, skin and cleaning products from its own site, maplus.it; its glide waxes print a snow temperature, stored as their snow range, and its Gripwax klisters and sticks an air temperature; its GM Block Professional and Performance waxes go on with the wool roto). Each is safe to run twice.
- A placeholder **Today** screen that shows who is signed in and links to the wax box.

**Learn tabs.** Learn has tabs at the top, each its own list: **Notes** (the default), **Videos** (`?tab=videos`) and **Glossary** (`?tab=glossary`: the words of waxing in plain language, A to Z, grouped by letter; `src/lib/learn/glossary.ts`, tested. It holds every How? explanation, filed under its word, plus the app's own words such as air versus snow range, the snowball test and fluoro; terms are added as they come up). They are listed in `src/lib/learn/tabs.ts`; a new tab is an entry there and a component on the page. The How to use guide sits at the foot of the page.

**My waxing notes** (`/learn`, `/learn/notes/…`): each skier's own short articles (waxing instructions, notes on products, how-tos, accommodation, restaurants, shops, other; migration `20261221000000` added the three trip sections), listed by section on the Learn tab, newest edit first, with a search once there are more than four. Tap one to read it; Edit and Delete (two taps) are on its page. Plain text, line breaks kept. Private to their writer by Row Level Security (table `learn_notes`, migration `20261220000000_learn_notes.sql`), except that an admin can **Publish to all users** one of their own (migration `20261222000000`): every user then reads it, read only, under *Shared by the admin*, and only the admin can edit, unpublish or delete it; the rules are in `src/lib/learn/notes.ts`, tested.

**Background photos:** the owner's own trail photos, faint behind every screen, the next one fading in each time a page is opened (`components/background-photo.tsx`, nine files in `public/backgrounds/`). Cards stay solid, so text never sits on a photo. How strong they show is the opacity of `.background-photo` in `globals.css`: 0.121 in light mode and 0.176 in dark (made 10% stronger at the owner's request; dark needs more to show at all).

**About this app** (the foot of Account): a **Tech stack** PDF and a **Security summary** PDF from the December 2026 security review (`public/docs/`, sources in `docs-src/`). Like every page, they need a sign-in.

**How to use** (`/learn/how-to`): a brief guide in the app, reached from the top of Learn and from Account, one fold per part (getting started, Today, starting and recording a wax job, rating, the wax box, venues, for the admin, history). Its text is in `src/lib/learn/how-to.ts`, also the source of the shareable copy, so update it with the screens.

## Set up

You need a free [Supabase](https://supabase.com) project and Node.js 22 or later.

1. **Supabase (website):** create a project. Then open **Project Settings → API Keys** and keep the tab open; you need the publishable key and the secret key. The project URL is under **Project Settings → Data API**.
2. **Terminal:** in this folder, install the packages:
   ```bash
   npm install
   ```
3. **Terminal:** make your settings file from the template, then open `.env.local` in a text editor and paste in the URL and the two keys:
   ```bash
   cp .env.example .env.local
   ```
   The secret key can bypass every privacy rule. It stays in `.env.local`, which git ignores. Never share it or commit it.
4. **Terminal:** connect this folder to your Supabase project and create the tables. `link` asks for the project's database password.
   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
   The project ref is the part of the project URL before `.supabase.co`.
5. **Supabase (website):** open **Authentication → URL Configuration**. Set **Site URL** to where the app runs (`http://localhost:3000` for now), and add `http://localhost:3000/auth/confirm` under **Redirect URLs**. Add your live address in the same two places once you deploy.
6. **Supabase (website):** sign-up is by invitation, and a new project has nobody on the list, so let yourself in first. Open **SQL Editor** and run this with your own address:
   ```sql
   insert into public.signup_invites (email) values ('you@example.com');
   ```
   After you have created your account (step 7), make yourself the admin who manages invitations:
   ```sql
   insert into public.app_admins (user_id)
   select id from auth.users where email = 'you@example.com';
   ```
7. **Terminal:** start the app:
   ```bash
   npm run dev
   ```
   Open http://localhost:3000, create an account, then tap **Wax box → Add a wax**.

### Deploying to Vercel

**Vercel (website):** import the GitHub repository, and under **Settings → Environment Variables** add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, ticked for **Production** and **Preview** (a preview without them shows "Internal Server Error"). Do **not** add `SUPABASE_SECRET_KEY` to Vercel: only the seed script uses it, and the seed script runs on your computer.

The live app runs at **https://www.mywaxplanner.com**, always with the `www`. Its server code runs in Vercel's Portland region (`vercel.json`), next to the Supabase database in Oregon (us-west-2). On 6 December 2026 the bare domain, mywaxplanner.com, had no DNS record (an invited friend who typed it got "server can't be found"); to make it work, add it in **Vercel → the project → Settings → Domains**, redirecting to the www address. Its sign-up emails come from `noreply@mywaxplanner.com` through Resend: **Supabase → Authentication → Emails → SMTP Settings** holds Resend's server (`smtp.resend.com`, port 465, user `resend`, an API key as the password), and the domain's DNS carries Resend's DKIM, SPF and DMARC records. Supabase's own mailer allows only two emails an hour, which is not enough for sign-ups. The first emails from a new domain can land in Spam.

## Adding waxes

Each wax you add is saved for you alone. The next time you add a wax, brands you've used before are suggested as you type, and adding the same wax twice tells you it's already in your box.

**Two ranges.** Some waxes print one range for new snow and another for old or transformed snow (Swix kick waxes, e.g. −1 to −7 °C falling, −3 to −10 °C old). *Add a wax* has an optional **Second range: old or transformed snow**, open for grip waxes and under *More details* for others (migration `20261213000000_old_snow_range.sql`). Suggestions use it on fine-grained, transformed, icy, wet, dirty or man-made snow and the first range on falling or fresh snow (`src/lib/wax-box/old-snow.ts`, tested); the list shows both.

**Iron temperatures.** The shared catalogue carries the iron temperature only where the maker publishes one: Swix on each product page, Vauhti in its cross-country guide (150–200 °C, stored as 150), Toko in its Hot Wax manual by colour (130 / 140 / 150 °C); Rex publishes none for the waxes listed; Skigo only for CM26 and Cold Powder Booster (160 °C). A printed range is stored as its lower end. Migration `20261218000000_catalogue_iron_temps.sql` lists every source. Where the catalogue is blank, a skier enters their own on the wax's page (**Your iron temperature**, `user_snow_ranges.iron_temp_c`, migration `20261217000000`); plans and the wax-along use it, but never over the maker's figure. On *Add a wax* the iron temperature box sits beside the ranges. **Your iron temperature** is offered only for waxes that are ironed (solid and powder glide waxes, top coats, base prep and grip binders), not for liquids, pastes, sprays, kick waxes or klisters. Vauhti's older *Waxing Guide 2024–2025* gives temperatures per race recipe rather than per wax (UP Polar 150 °C on cold days, 180 °C on warmer ones; powders "approx. 150–160 °C"), so the catalogue keeps the cold end; Rex's 2008 Racing Guide covers only older fluoro waxes, none of them in the catalogue.

**Air versus snow temperature.** Most wax makers print an air-temperature range (Swix, Vauhti, Toko, Rex, Skigo, Masterwax and Star all do), and most skiers have no snow thermometer, so suggestions match the printed air range with the forecast's air temperature. If a brand rates its waxes by snow temperature, the range you type is a snow range. For an air-rated wax the form also offers an optional snow range, from your own testing or the brand's snow chart; it is used on days you measure the snow and type the reading into Today's Skiing Conditions. The app never converts air to snow, because that depends on sun, humidity and the night before. The wax box shows each range named: "−2 to −8 °C air", "−3 to −7 °C snow", or both. Today's saved conditions record whether the snow temperature is a reading (`SnowCheck.measured`: it differs from the estimate the card showed).

Temperatures are entered in °C for now. A range can be typed either way round: copied off the tin warmer end first (−1 to −10), it is saved colder end first (`src/lib/wax-box/ranges.ts`, tested). If a save is refused, the form scrolls to the reason ("Not saved yet: …") rather than leaving it under the button.

## The optional catalogue CSVs

You can skip this section. It is only for loading a ready-made list of brands and products that every user can pick from.

The loader reads two files: `data/brands.csv` and `data/products.csv`. Both contain only their header row for now, ready for your data. `data/brands.example.csv` and `data/products.example.csv` show the format with invented products.

```bash
npm run seed -- --check     # check the files; writes nothing, needs no database
npm run seed                # check, then add or update every row
npm run seed -- --brands path/to/brands.csv --products path/to/products.csv
```

- **Every row is checked before anything is written.** One bad row means nothing is saved, and every problem is listed with its line number.
- **Running it again is safe.** Brands are matched by name and products by brand + name, so a second run updates rows instead of duplicating them.
- **Nothing is ever deleted.** To retire a product, set its `active` column to `no`; anyone who already has it in their wax box keeps it.

**brands.csv**

| Column | Required | What goes in it |
| --- | --- | --- |
| `name` | yes | e.g. `Swix` |
| `temperature_basis` | yes | `air` or `snow`: how the brand rates its waxes |
| `website` | | |

**products.csv**

| Column | Required | What goes in it |
| --- | --- | --- |
| `brand` | yes | must match a name in brands.csv (or one already loaded) |
| `name` | yes | |
| `category` | yes | glide: `base_prep` `hydrocarbon` `synthetic` `liquid_glider` `paste_glider` `powder` `top_coat` · grip: `hardwax` `klister` `binder` `grip_spray` `skin_care` · cleaners: `base_cleaner` `wax_remover` `fluoro_remover` `skin_cleaner` `citrus_solvent` · consumables: `fibertex` `fiberlene` `cork` `sandpaper` `structure_insert` |
| `sku` | | |
| `form` | | `block` `liquid` `spray` `paste` `powder` `tube` `gel` `sheet` `roll` `insert` `other` |
| `published_temp_min_c`, `published_temp_max_c` | | the range printed on the product, in °C |
| `snow_temp_min_c`, `snow_temp_max_c` | | the same range as **snow** temperature (see below) |
| `old_published_temp_min_c`, `old_published_temp_max_c` | | a second printed range, for old or transformed snow (e.g. Swix kick waxes) |
| `old_snow_temp_min_c`, `old_snow_temp_max_c` | | that second range as **snow** temperature |
| `snow_types` | | any of `falling` `fresh_set` `fine_grained` `transformed` `icy` `wet` `dirty` `man_made`, separated by `;` |
| `humidity_bands` | | any of `dry` `mid` `wet`, separated by `;` |
| `fluoro_status` | | `fluoro_free` `low` `high` `unknown` (blank means unknown) |
| `layer_roles` | | any of `cleaning` `base` `temperature` `top_coat` `powder` `binder` `kick` `cover` `skin_care` `finish`, separated by `;` |
| `iron_temp_c` | | 80–180 |
| `price`, `currency` | | e.g. `24.95`, `CAD` |
| `buy_url` | | must start with `https://` |
| `active` | | `yes` (or blank) or `no` |

Spellings are forgiving: `Fluoro-free`, `Fresh Set` and `fresh_set` all work, and so do minus signs pasted from a PDF (`–8`).

The same air-versus-snow rule applies here: for a brand rated by snow temperature leave the `snow_temp_` columns blank and the published range is copied across; for one rated by air temperature, fill them in only if you have a snow range: the published air range is what suggestions use, so leaving them blank is normal and needs no warning.

## Commands

```bash
npm run dev         # the app, at http://localhost:3000
npm run build       # production build
npm run lint
npm run typecheck
npm test            # the pure-logic tests (lib/**/*.test.ts); no database needed
npm run seed        # load the catalogue (see above)
```

**Privacy rules check.** [`supabase/tests/rls_check.sql`](supabase/tests/rls_check.sql) signs in as two made-up users and checks 80 rules: what each can do with their own data, that neither can see or change the other's, and that nobody can sign up without an invitation or manage invitations without being an admin. It undoes everything when it finishes. Run it only against a local database (`npx supabase start`, which needs Docker), never against your live project:

```bash
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -v ON_ERROR_STOP=1 -f supabase/tests/rls_check.sql
```

## How the code is laid out

| Path | What it is |
| --- | --- |
| `supabase/migrations/` | The database: tables, privacy rules, photo bucket, tools list |
| `src/proxy.ts` | Keeps the sign-in cookie fresh, and sends a visitor with no session to `/login` (Next.js 16 renamed `middleware.ts` to `proxy.ts`) |
| `src/app/(app)/` | Screens that need an account. `src/proxy.ts` sends a signed-out visitor to `/login` before any of them renders (only `/login` and `/auth/…` are open, `isPublicPath`); `layout.tsx` and `loadSkierContext` check again |
| `src/app/login/`, `src/app/auth/confirm/` | Sign in, create account, and the email confirmation link |
| `src/lib/setup/` | The getting-started checklist and what each step's page offers next |
| `src/lib/profile/` | Your name, and how you wax (guided or expert) |
| `src/lib/history/` | History: the list's query, the spreadsheet, Share, Compare, Insights, Record a wax job and Copy to other skis |
| `src/lib/invites/` | The app's half of sign-up by invitation |
| `src/lib/nav/trail.ts` | Where each back link goes |
| `src/lib/supabase/` | The two Supabase connections: `client.ts` for the browser, `server.ts` for the server. Both obey the privacy rules; `createServiceClient()` in `server.ts` does not, and nothing in the app uses it yet |
| `src/components/` | The bottom tab bar, the Waxes / Tools / Skis switcher, the skier picker, the getting-started checklist, the session page and the two-tap Delete |
| `src/app/(app)/wax-box/` | Waxes (list, add, a wax's page, edit), `tools/` and `skis/`, each with its own `actions.ts` |
| `src/lib/wax-box/` | Reading the wax box, the wax search, and the temperature line on each wax |
| `src/lib/skis/` | What a ski save may contain |
| `src/lib/recommend/` | The engine (`engine.ts`), its loader (`load.ts`) and the How? explanations under waxing steps (`how.ts`) |
| `src/lib/learn/` | Learn: the tabs, notes, videos, the in-app guide (`how-to.ts`) and the Glossary (`glossary.ts`) |
| `src/lib/catalogue/` | The rules a wax must pass (shared by *Add a wax* and the CSV loader), the allowed values, and the words shown for them |
| `scripts/seed-catalogue.mts` | The `npm run seed` command |
| `src/app/icon.svg`, `scripts/make-icons.mjs` | The app icon, a white folder on the app's blue, drawn once. `node scripts/make-icons.mjs` makes every size from it: `src/app/apple-icon.png` (iPad and iPhone home screen), `public/icons/` (the install icons) and `src/app/favicon.ico` (the browser tab) |
| `src/app/manifest.ts` | What a phone uses to install the app: its name ("Wax Planner" under the icon), the icons, full screen without the browser's bars, and the page colour for the splash screen. The Apple half (Add to Home Screen) is `appleWebApp` in `src/app/layout.tsx` |
| `src/components/update-bar.tsx` | "A new version is ready" with **Reload**, shown above the tab bar once a newer version is live (it asks `/api/version` every few minutes and when the app comes back on screen) |
| `scripts/android-check.mjs` | The weekly Android check: signs the test account in on an emulated Pixel 7 at the live site and checks every main screen (sideways scrolling, tap targets, headings, errors). A scheduled task runs it every Monday evening and sends the owner a short report; CLAUDE.md has how it signs in |
