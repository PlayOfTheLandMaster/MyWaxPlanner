# My Wax Planner: second workflow review

31 December 2026, on `main` after #402. Shops first, as most of what is new is
theirs. Walked in a browser against the local copy, as a made-up shop (phone and
iPad size) and as the demo season's skier; the club screens were only read in the code. The first
review is `WORKFLOW_REVIEW.md`; everything in it is done except its item 20, which is parked.

Items 1 to 14, 16, 17 and 19 are done, and 18 but for its table (31 December 2026). Mark an item done when it ships.

## A. Faults, all four fixed (each reproduced in the browser, except 4)

1. **Enter in Transaction number files the job as Save for later.** On the
   shop's wax job form, Enter presses the form's first submit button. A barcode
   scanner types Enter after the number, so scanning a receipt there saves a job
   that was meant to be finished: it goes to Sessions, with no label and no tech.
2. **Two of History's filters find nothing for a shop.** The chart shows the
   customer's own place and snow temperature (from `label_ratings`), but Venue
   and Snow temperature filter the wax job's own, which a shop's job never has. A
   job showing Canmore and −7 disappears when filtered by either.
3. **Waxing history, on Customers, still filters by Organization**, which #401
   took off a shop's filter. It opens as "Filter (1)", with nothing in the fold to
   untick, only Clear.
4. **Deleting a finished job also kills its printed label and the customer's
   rating** (both are deleted with it), and the warning names only layers,
   conditions and photos. Since tried: the label then says it is not in use.

## B. Fewer taps for a shop's wax job, all four built

A returning customer by ID, one wax, no Today's wax: 7 taps to Finish (Record,
Continue, 2 for the skis, 2 for the wax, Finish). With Today's wax set: 5.

5. **Today does not say that jobs are saved for later.** Skis taken in are only on
   Sessions. A line on Today, "2 wax jobs to finish", as skiers have for ratings.
6. **The skis as buttons, not a pull-down**, when a customer has up to about four
   pairs: one tap instead of two, and the technique follows from the pair, so
   Skate / Classic need show only when there is no pair.
7. **Tapping a customer in the list goes straight on**, without Continue. The
   Transaction number is asked on the next screen too, so nothing is lost.
8. **The waxes higher up.** On an iPad they start 992 px down a 1180 px screen,
   under the date, race or recreational, and temperature. Skis then waxes, with
   the date, kind and temperature folded into one "More" line below.

## C. Things a shop is shown and cannot use

9. **How to use My Wax Planner is written for skiers**: guided mode, rating,
   I'm Done Skiing. A shop needs its own short page: Today's wax, a job, the
   label, the customer's rating, finding an old job.
10. **Wax box → Tools, and My wax boxes**, feed plans, and a shop never plans.
    So does the preference Suggest waxes from brands I don't own.
11. **A customer's page** asks for birth year, weight, usual technique and
    consent for a feedback link shops do not have, and has two Save buttons.
12. **History's filter** has Kick, Snow humidity and Air humidity, which no
    shop job holds.
13. **The finished job's page** has Edit this record as its second blue button,
    Shop numbers (also in Edit), and Share a summary (which names no customer).
14. **Two names for one person**: Anna Berg on Customers, Anna B. on the wax job.
    A shop with two Anna B.s needs the whole name on its own screens. Labels
    keep to initials.
15. **Sessions takes a whole tab** and is nearly always empty for a shop. With
    item 5 done, the tab could go. The owner's call.

## D. Everyday skiers

16. **Record a wax job, in Expert mode**, has a pill, "Expert mode · Change in
    Account". The switch is on Today now, so the line can go.

Otherwise sound: on the 17 screens opened nothing scrolls sideways, and no page failed.

## E. Behind the scenes

17. *(Done, 31 December 2026.)* **CLAUDE.md is 168 KB**, read in full at the start of every session. Move the
    parts about one subject (shops, payments, venues, waxing steps) into skills
    that load only when needed. No rule is lost.
18. *(The code is gone; the table waits for the owner's yes.)* **Dead code:** `deleteVenue` and `loadDefaultMode` are used by nothing. The
    `saved_filters` table has had no screen since History's filters changed;
    dropping it is a database change and needs the owner's yes.
19. **`ux/` holds 19 MB, mostly before-and-after screenshots** of a finished project.

## Suggested order

First 1 to 4. Then 5 to 8 as one change, from a drawing. Then 9 to 14. Then
17 to 19 on a quiet day. 15 last, once 5 has been lived with.
