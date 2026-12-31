---
name: wax-box
description: "A skier's waxes and skis, named boxes, fluoro and discontinued marks, iron temperatures, snow types, quick add, the photo scan on trial, and the shared catalogue: where each figure may come from, shared pictures and Wax details. Load when touching /wax-box, lib/wax-box/, lib/skis/, lib/catalogue/, lib/wax-scan/, lib/sources/, /account/waxes, products, or before adding a shared wax."
---

# The wax box, skis and the shared catalogue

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
  (`readOrder`, `moveColumn`, saved as `wax.skiChartOrder`, on the account and the device as in the `history-insights` skill),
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
  on Your Preferences (the `suggestions` skill) leaves them out of suggestions. The box
  still lists them.
- **Named wax boxes are subsets of the wax box, never a second box**
  (`wax_boxes`, `wax_box_items`, `20261254000000`, the enhancement batch's
  item 4): an item points at a `user_products` row, so amount, notes, photo
  and Discontinued stay on the one row. "All my waxes" is not a row: no box
  picked means every wax. With a box picked, a wax owned but outside it is
  not listed to buy (the skier has it, just not in that box).
  A box's name is unique whatever its capitals (`20261256000000`): "race
  box" beside "Race box" read as one box twice in the pull-down.
- **Saving or deleting a pair returns to the list as it was left**
  (`BackField` in `ski-form.tsx` and the delete form, `safeBack` in
  `wax-box/skis/actions.ts`): the Skis page's skier filter lives only in the
  address (`?skier=`), so a fixed redirect to `/wax-box/skis` dropped it and
  showed Today's skier instead (the owner's report). List or Chart is a
  cookie and survived either way.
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
- **Skin care is filed under Cleaners and solvents, not Grip** (the owner's
  call, `20261227000000`): beside the skin cleaners. Its category stays
  `skin_care`, so the engine (by category and layer role) still uses it on a
  skin ski's skin_care layer, and a wax job's layer offers Cleaners and
  solvents on grip layers too. `products.category_group` is generated: change
  it with `alter column … set expression` (PostgreSQL 17) and change
  `CATEGORY_GROUPS` in `lib/catalogue/labels.ts` with it.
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

## Scan a group of waxes (on trial)

The owner's idea (12 December 2026), built while they had no waxes to try it
on, so it is **switched off by default and made to come out cleanly**:

- **Shown only when `ANTHROPIC_API_KEY` is set in Vercel and the user is an
  admin** (`scanAvailable` in `lib/wax-scan/available.ts`). Without both, Add
  a wax shows it greyed as a paid feature (the `plans-payments` skill), and `/wax-box/scan` and `/api/wax-scan` refuse. Removing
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
