---
name: suggestions
description: "How the app picks a wax: air or snow temperature, new and old snow, best match, what ratings teach it, rules, graphite bases, advice lines, the suggestion settings; and how each waxing step and its How? is worded. Load when touching lib/recommend/, the rules table, lib/tools/, or when a suggestion looks wrong. Changing the logic needs the owner's approval."
---

# Suggestions and waxing steps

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
- **Best match means the whole session** (the enhancement batch, item 3):
  an air-rated wax is scored on the average, the low and the high of the
  session's air (`air_temp_min_c`/`air_temp_max_c`, the forecast window; four
  hours from Today's buttons and by default on the planner's first screen), equally. `inRange` still means the average
  alone and drives the shared-list shortfall; `coversDay` is both ends too
  and decides Best match against Close fit. With no low and high (old saved
  conditions) nothing changes. Saved plans from before have no `bestMatch`
  or `others`; the page falls back to `boxFits` and shows none.
- **The plan says which temperature it matched on, and what to buy when
  nothing in the box covers today** (`lib/recommend/explain.ts`). Each pick
  carries `basis`, `t` and `inRange`; a temperature-chosen layer (`TEMP_CRITICAL`)
  whose box pick is out of range has `boxFits` false, and its `market` is
  then the shared waxes that cover today, shown open with "Have it? Add it to
  your box". Saved plans from before have none of these fields; nothing reads
  them from a saved plan.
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
