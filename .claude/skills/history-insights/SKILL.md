---
name: history-insights
description: "The History chart, its filters and column choices, long tables, the shared Columns fold, days similar to today, Insights' charts, and Compare sessions. Load when touching /history (the list), /history/insights, /history/compare, DataChart, lib/chart/, or lib/history/chart and insight files."
---

# History, Compare and Insights

- **History lists rated sessions only** (the owner's call): `historyQuery`
  filters `status = completed`, which only a rating sets (`statusFor`), so the
  spreadsheet follows. Under way or skied-not-rated is the Sessions tab's
  job; do not bring back a Status filter or an "In Progress" tag in History.
- **History is a chart, the Skis chart's way** (the owner's request,
  `lib/history/chart.ts`, `components/history/history-chart.tsx`): a row
  per session, eight columns to start (Date, Venue, Skis, Snow °C, Glide,
  Grip, the owner's six, and Strava and Pace, added at the owner's request
  on 12 December 2026), the rest under Columns, remembered on the account
  (`wax.historyChart…`). Date stays put while the rest scrolls; a heading
  sorts; a tap on a row opens the session. Both charts are `DataChart`
  (`components/data-chart.tsx`, column rules in `lib/chart/columns.ts`):
  change the shared part there, not in one chart. Rows have no X: a row in a
  table is too easy to hit, so delete is on the session's page.
  **Column choices live on the account** (`profiles.chart_prefs`,
  `20261290000000`, the owner's request of 22 December 2026; rules in
  `lib/chart/prefs.ts`, saved by `saveChartPref`): the installed app and
  Chrome on one iPad keep separate browser storage, so a choice kept only
  in localStorage showed in one and not the other. The device keeps a copy
  so the chart draws at once; the account's copy is seeded into it before
  the first client read (no flash), and wins. An account with none takes
  the device's once, so an earlier choice is not lost. A new chart's
  `storeKey` must be added to `CHART_KEYS`, or its choice is never saved.
  **Filter is a checklist**: ticks in one group mean any of them (`.in()`,
  brands `.overlaps()`), the groups all apply; Venue, Skis, Snow type and
  Brand used, the long groups, fold into a pull-down row that names what is ticked
  (`TickPulldown`, the owner's request of 22 December 2026): a
  `<details>`, not a `<select multiple>`, so several still mean any and
  the ticks stay in the GET form while folded; the snow range stays two
  number boxes; Period is one-choice, chosen only in the fold (the This
  season / Last 30 days / All time tabs were removed, the owner's call), and
  the fold's own row names the period in use. **Whose sessions is a row of photos
  above Filter**, as on the Skis tab (the owner's request): Everyone, the
  account holder, then each skier; none in the address means the skier
  picked on Today (the owner's call, 22 December 2026; it was Everyone
  from 12 to 22 December, and Today's skier before that). Wax box → Skis
  still starts on Everyone.
  It replaced the "Waxing for" banner and Filter's Whose skis, rides through
  Apply Filter and Clear as a hidden `skier`, and is not counted in
  Filter (n) (`activeCount` skips it). A ticked group sends
  one value each, so read the address with `getAll` (the export route once
  used `Object.fromEntries`, which keeps only the last).
  **No saved filters** (the owner's call): the screen, its actions
  and the `saved_filters` table are gone (`20261315000000`).
  **A phone held upright is asked to turn sideways** (`portrait:max-sm:`,
  CSS only, never on the iPad), which is why the manifest no longer locks
  the installed app to portrait (`orientation: "any"`).
- **"Wax jobs in conditions like today's" is History's Days similar to
  today** (the first choice in the Filter fold, `lib/history/similar.ts`): snow within
  3 °C (exactly, to a tenth), the same snowball result, all seasons, best glide first. A separate
  page grouping such jobs by location was built and withdrawn at the owner's
  word (#102, closed): "the feature is already there". Extend this filter
  rather than adding a second way to ask the same question.
  **It is a tick box like the rest and waits for Apply Filter** (the owner's choice, 31 December 2026: applying
  at once, for a day, closed the fold under them). It sends one value (`similar`) that `parseFilters` works out,
  with `similar_was` while on, so an untick is seen; no script fills in the boxes.
  Its range never shows in the From and to boxes (`fieldsShown`): shown there, it read as a default, and stayed when the
  tick came off. Filtered by names it. Apply Filter is in the
  `stickyBar` because the owner missed it at the foot of the fold. A shop's range is filtered in the
  app (`byShown`), so the database's log never shows it: a log without a range proves nothing for a shop.
- **Glide waxes and Grip waxes are two columns** (the owner's request, 31 December 2026), read from the layers
  (`loadZoneWaxes`): the view's `waxes` text runs them together, and one column of it read as glide only. Grip waxes
  follows the Grip rule, a dash on classic with none and NA on skate. A saved choice with the old column shows both (`split` in
  `columnSet`): do the same whenever a column is renamed or divided.
- **A long table draws 50 rows, then Show 50 more** (the owner's choice, 30 December 2026, over a fold, a
  fold a month and pages; `useShowMore`, in `DataChart`, the wax sheet and Compare's picker, which draws a ticked session wherever it is). Every row is still on the page, so
  a sort covers them all. What must stay in reach goes above a table, not under it.
- **The Columns fold is one component** (`components/column-picker.tsx`), shared by
  `DataChart` and Admin → Wax details, whose cells are edited in place and so draws
  its own table (the owner's request, 29 December 2026). Its Wax column cannot be
  hidden: it is the row, and says "Saved". A heading there sorts once, when
  tapped, so a row being filled in stays under the finger.

## Insights charts

- **Every chart and list on Insights is a fold, closed by default** (the
  owner's call, 19 December 2026, `InsightFold`). The charts that read
  the air and the forecast (`lib/history/insight-charts.ts`) sit beside the
  list on the same topic, glide or grip (the owner's option 2), not in a
  block of their own. Each says what it found in one line
  (`insight-findings.ts`): what the numbers show, never advice.
- **The two buttons at the top are Glide and Grip** (the owner's words, 23
  December 2026; they were Glide wax and Grip wax), and they pick the wax,
  not the technique: Glide counts glide waxes from skate and classic days
  alike. Skate and Classic were considered and dropped the same day, as those
  names would be wrong unless each button also filtered the days.
- **A wax's range on these charts is the air range printed on it**
  (`published_temp_*` for an air brand); a wax with none draws no band. Your
  best wax for each snow temperature still uses the snow; leave it so.
- **Glide wax ratings (and Grip wax ratings) is one line per wax, on air
  temperature only** (the
  owner's design, 23 December 2026, from a prototype; `ratingLine`,
  `WaxLines`). It replaced two charts of dots, one on snow and one on air.
  The owner's calls: a short chart per wax stacked on one scale (92 px, at the
  card's real width, so an iPad does not stretch it), smooth lines, and a
  little less smoothing than first drawn: a day counts half as much
  one degree away and a quarter two away. Dashed means nothing was rated there,
  and a small dot marks each degree that was (the owner's yes, same day).
  The curve is monotone, so it cannot show a peak the averages do not have,
  and it stops at the coldest and warmest degree rated: gaps are filled in,
  nothing is guessed beyond them.
  Reading a degree swaps the average for "3.7 at −9°" ("~3.7" on a dash) and
  keeps the wax's total days in place (the owner's call). It once counted the
  days at that degree; that was nearly always 1, and the owner had it removed.
- **A red line on each wax's chart is the air now at Today's location** (the owner's request, 31 December 2026; `WaxLinesNow`,
  `--now`), on Glide and Grip alike, from the same two hours Today and Days similar to today read (`loadForecastNow`). A
  shop's location is where Today's wax was chosen for that day, else its home. The key above the charts names the place and
  the figure. The scale never stretches to it: outside the days skied there is no line and the key says so.
- **The forecast's air is read by id, not embedded**: a session has two
  conditions rows on composite keys, and PostgREST cannot pick one by the
  column name (it said "Could not find a relationship").
- **Which skate pair to take joins its averages with a slight curve**
  (`smoothCurve`, the owner's request, 23 December 2026): only the corners
  are rounded; it still goes through each 3-degree average.
- **The rating filter is plain number buttons, All and 1 to 5** (`RatingPick`,
  23 December 2026). It had a coloured dot per rating, left from the charts
  of dots, and the owner read it as a legend with nothing to explain. No
  label beside the buttons either: the intro says what a tap does.
- **Places are a list, not a colour each, on How far off the forecast was**
  (`forecastPlaces`, the owner's yes, 23 December 2026): a skier with a dozen
  places would get a dozen colours. Each says which way the day usually
  turned out; misses both ways read "either way", never averaged to "about
  right"; under three days is Other places. The season at a glance keeps
  its two colours, with Other places (grey) in its key, and is the last
  section on the page (the owner's call, same day).
- **No chart of pace against the glide rating** (Does the glide rating match
  the stopwatch?): the owner had it removed on 23 December 2026. Pace on each
  wax stays.
- Series colours are `--series-1` to `--series-3`, only on charts, each
  with a key in words.


- **A comparison table needs `table-fixed`.** Left to the browser, column
  widths follow their content, and on iPad Compare sessions gave the first
  session most of the row. Fixed layout plus a minimum width per column
  (`compare-table.tsx`) keeps columns equal and scrolls sideways on a phone.
- **Compare's picker uses History's filters, not a copy of them** (the
  owner's request, 12 December 2026: a long history was a long list to
  scan). `HistoryFilters` is the photo row, the Filter fold and the
  "Filtered by" summary for both pages; the picker's list is
  `historyQuery`, so it shows what History's chart would (rated only,
  Today's skier unless another, or Everyone, is picked; it once showed Today's skier's last 60,
  planned ones included). The filters and `ids` share the address; a
  session ticked earlier that the filters now hide is listed first under
  "Ticked already", so a filter never drops a tick, and `CarryTicks` sends
  the list's ticks with Apply Filter. Change a filter on one page and the
  other follows.
- **Compare sessions leads with How it went** (the owner's call, 12
  December 2026; `compareSections`, tested): the ratings are what a
  comparison is for. The column headings name each session's place and
  date, so the sections below can follow. **Wax** comes second (the
  owner's call, same day): the glide layers lined up by role, then a single
  Grip wax row listing every grip wax a classic session used, in prep
  order; there is no separate Grip wax section. Rows empty for every
  session are dropped, except Pace (`always`, the owner's call), which
  shows dashes until paces are entered. Conditions follow, and **Ski info**
  is last (once "When and where", renamed and moved by the owner, same
  day): skier, skis, technique, kind, event and Strava, with no Date or
  Venue rows because each column's heading names them (a race heading names
  its event, so the venue is a line under it). Ski info ends with a
  Strava row (`kind: "link"`, the owner's request): each value is checked
  by `readStravaLink` and drawn as View on Strava ↗; the row is never
  marked as differing, since two links always differ. Only the section
  headings are tinted; every row is white (the owner's call, 12 December
  2026), and a row that differs is bold with an accent bar on its label.
