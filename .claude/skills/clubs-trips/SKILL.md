---
name: clubs-trips
description: "Organizations and their staff, trips, the Team tab, the welcome question, the spreadsheet grids for skiers, skis and wax jobs, and skier feedback by link. Load when touching lib/organizations/, lib/trips/, lib/feedback/, components/grid/, /team, /trips, /welcome, or can_use_organization."
---

# Organizations, trips and races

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
