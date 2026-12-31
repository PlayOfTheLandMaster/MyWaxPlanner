---
name: shops
description: "How a shop's account works: customers instead of skiers, Today for a shop, Today's wax, the tech, the shop's own wax job, Customer ID and Transaction number, Hot Box, a customer's rating, and the demo shop whose data must be kept. Load when touching lib/shop/, components/shop/, history/new/shop-job, loadShop, organizations.day_wax, or anything a shop sees."
---

# Shop accounts

- **A shop's unfinished job is offered, never put back unasked** (the owner's point, 30 December 2026):
  one customer may bring two pairs in a day. `UnfinishedJobs` lists every one begun for that customer today,
  whatever Transaction number came with it; Wax another pair gets a draft name of its own.

## Shop accounts (built in three steps)

The owner's request of 29 December 2026: an account ticked **Shop** on Admin →
Each account (`account_plans.shop`, `20261305000000`) works its own way. Ski
labels stays its own tick, a paid extra: a shop without it sees a short sales
pitch (`LabelsPitch`), which must promise only what is built.

- **The tick changes what is shown, never what may be read.** `loadShop()`
  (`lib/shop/load.ts`) is the one test, null for everyone else. An account that
  is not a shop must look exactly as before.
- **A customer is a `skiers` row**; only the word differs. Write a sentence once,
  with "skier" in it, through `loadSay()` (server) or `useSay()` (client). A new
  screen a shop can reach does the same.
- **Always expert, and Today is the shop, its logo, its tech, Today's wax and Record a wax job**: a shop
  does not know where or when its customers ski. No picker, weather, day or rating.
- **Today's wax** (the owner's idea and choices, 30 December 2026; `organizations.day_wax`,
  `20261312000000`, `lib/shop/day-wax.ts`): set on Today, it fills in each new wax job until the shop's own day
  ends, worked out from `set_at` on reading, so nothing clears it. It only starts a form: never write it into a
  job already begun, finished or saved for later, and Wax the same way again keeps its own job's waxes. A layer
  from it is marked `day` until anything on it is changed; grip ones hide on skate and on classic pairs that take
  no grip wax (`layersFor`), and an untouched one does not make a draft worth restoring. Shops only for now; clubs
  and teams are a later idea, and it is of no use to a person or a family.
  **Choosing it brings back the location, forecast and snow, inside Set Today's Wax only** (the owner's yes, the same
  day; `day-wax-place.tsx`, `place` in the same column): Today itself stays without them. The forecast is for 10:00,
  or now if later (`skiStart`), and Today or Tomorrow is asked because a shop often waxes for the next day. Its air
  fills in each job's Expected temperature, marked `prefilled` in a draft so it does not count as work begun. The
  place never reaches the label's page: a shop does not know where one customer skis. Same wax as last time takes
  a fresh forecast; it is on an empty new wax job too, under "Today's wax is not set", and Clear asks first (both 30 December 2026:
  the owner cleared it with a stray tap and took the empty form for a fault). The card never lists the last one's waxes while none is set: the owner read them as chosen.
  **Its list is the places within 150 km of the shop's home**, nearest first, with the last one used (`nearbyIds`, the
  owner's yes, same day: a shop in Alberta was offered Swiss ones). By distance, not province, for a shop near a
  border; Show all locations brings in the rest, grouped, and with no home everything shows.
  **While choosing, Today shows nothing under the card** (the owner's request, 31 December 2026): Record a wax job there
  looked like the next step. Save or Cancel closes it and goes to the top of Today.
  **Each wax is a box edged in the colour of its temperature range** (the owner's choice, 31 December 2026, over a lighter
  panel, larger names, and the colour in the wax's name): plain rows were lost in the card. Two violet waxes can so have a blue
  edge; the owner knows. A range too wide for one colour is white, and one not known a faint grey (`TIN_EDGE`, `tinForRange`).
  Its heading names the place once set, not bold (the owner's layout), so the line under it does not (`dayLine`).
  A place chosen is always saved: saved before its forecast came to the screen, the save reads the forecast itself,
  and with none `air` and `snow` are null and the card says so. It was once dropped in silence.
  **The arrow beside the temperature reads the forecast again, from now on** (the owner's idea, same day;
  `refreshDayWax`): waxes, jobs already started and snow corrected by hand (`corrected`) stay. With no answer nothing
  changes. No line says a wax no longer suits the air: there was one for each wax, and the owner had it removed
  (31 December 2026), as each box shows its range. The forecast behind it is kept 15 minutes (`fetchHours`; an hour for one this
  device fetched), so a second tap may show the same figure.
- **The tech is picked on Today, beside the shop's name** (the owner's idea and choices, 31 December 2026; `lib/shop/tech.ts`,
  `TechPicker`): a cookie, not a column, so two benches each have their own, and it ends with the shop's day. `saveShopJob`
  writes the name to `waxed_by` (plain text, as everywhere) when a job is finished: a job saved for later has none, and an
  edit never changes it. Plain text with an arrow, no box: the owner found one too strong on the photo. **A wax job goes no further without one**
  (the owner's rule, same day; it was optional): `TechFirst` asks "Who is waxing?" in place of the job, new or saved for later, so every way in meets it, and a
  shop with no staff is sent to add some. `saveShopJob` refuses Finish too, for a form left open past the day, and offers the names
  there, as leaving would lose the draft. A finished job is edited without asking. Never printed on the
  label; its page says "Fred S." (the `ski-labels` skill).
- **Customers takes Team's place, right after Today** (other accounts' tabs keep their order), and is the shop's own organization page, without
  roles, groups or trips. `/team` and `/trips` say so (`NotForShops`), not a redirect.
- **A shop's name is its organization's, set under Edit this shop only.** Your Preferences
  leaves out the person's name, body, home venue and Plans start as, and `saveSettings`
  leaves alone any field the form did not send.
- **The two spreadsheet links are a box of their own at the foot of Customers**, clear of the list, and a shop's rows there
  are an eighth shorter (the owner's note, 31 December 2026). A club's page is unchanged.
- **Set up your shop asks for a home location** until there is one: it is how a shop abroad gets its own list of places.
- **Customers lists only who is new or was waxed for in the last 24 hours** (the owner's
  request, 30 December; `splitRecent`), above a folded `DataChart` of everyone, All customers. It held only
  the older ones for a day and was hidden with none, which the owner took for missing.
  Its heading, "New, or waxed for in the last 24 hours", stays: "New customers created…" was tried on 31 December 2026 and
  put back, as the list holds regulars just waxed for too.
- **A Customer ID belongs to one customer**, whatever its capitals. The Customers
  screens, the wax job and the Shop numbers card check it (`idTaken`); the database does not.
- **A Transaction number may repeat, but another customer's is asked about** (the owner's yes, 30 December 2026;
  `numberInUse`, `lib/shop/same-number.ts`): one receipt may cover two pairs or a family, so never make it unique. **Use it
  anyway** is not a submit button: Enter presses a form's first one, and a scanner types Enter.
- **Two pictures, for shops only** (`organizations.icon_path`, `20261306000000`, the owner's
  yes): the logo for labels, their page and Customers, and an optional round icon for
  small circles. On a label, a logo twice as wide as it is tall stands alone
  (`standsAlone`): it holds the name. **A real shop's logo is never committed**, not as a
  sample or a fixture; the shop uploads its own.
- Lists start on Everyone (`listKey`): nobody is picked on Today.
- **A shop is not shown what it cannot use** (31 December 2026): no Tools, named wax boxes, brands to buy, Kick or humidity
  filters, Share a summary, or birth year, weight and feedback consent on a customer. Each is hidden, never deleted, and a save
  leaves alone what its form did not ask (`updateCustomer`, `saveSettings`).
- **A customer has their whole name on the shop's own screens** (`shownIn`, `fullName`), as two may both be "Anna B.". The
  names come from `loadSkierContext`; a new read of `skiers (name)` must go through one of the two. Labels, their page and
  anything public keep to initials.
- **Step 2, the shop's wax job, is built** (`20261307000000`, `history/new/shop-job.tsx`,
  `history/shop-actions.ts`, `lib/shop/wax-job.ts`): Customer ID and Transaction number
  first (exact match, whatever its capitals), or a name, or a new customer; then their
  skis, the waxes and Finish, which makes the pair's label the first time and opens the page that prints it.
  - **Finished means finished** (the owner's rule, same day): a shop's job is done once
    waxed. It is saved `completed` with no rating, so it is in History and never on
    Sessions, and **no shop screen asks for a rating**, Strava, a feedback link or a day
    skied. `awaiting_ski` stays true, as no day is known. Sessions lists only jobs
    **Saved for later** (`waxed_at` null): skis taken in, not waxed yet.
  - **The form follows the owner's chosen drawing** (31 December 2026): customer, Transaction number, skis, waxes, then
    **More** (date, race or recreational, Expected temperature, Glide Finish) and Hot Box. **Today's wax must show on a phone
    without scrolling**, so nothing new goes above the waxes. Up to four pairs are buttons (`SKI_BUTTONS`), which send the
    technique themselves; more keep the pull-down with Skate and Classic. A layer shows its wax and Suggest, the rest folded.
    Suggest with no temperature opens More at the box. A tapped customer goes straight on, and what was typed is dropped:
    it is part of a name, and must never be saved as their ID.
  - **Enter never saves a shop's wax job** (31 December 2026): it presses a form's first button, Save for later here, and a
    scanner types Enter after every number.
  - **Suggest** is one layer's answer from the planner itself, at the optional Expected
    temperature (`expected_temp_c`, air), from the shop's box only. The engine is untouched.
    A grip layer needs a snow type too, so it takes `guessSnowType` from the temperature
    alone and its note says which snow it assumed.
  - **Hot Box** (`hot_box`, the owner's idea): stored warm at least 24 hours after waxing.
    A tick on the job, not a wax. It and the temperature show on the label's page.
  - **Find by number and the Excel download are on History for a shop** (the owner's
    call, same day), never on Customers: there the box read as the start of a new wax job.
    Other accounts keep them on the organization's page.
    So a shop's History has **no row of customers' photos** (the owner's call, 30 December):
    opened for one customer it says so, with Show everyone. Compare and Skis have none either.
    **Every Customer ID box takes part of a name too** (the owner's request, same day;
    `components/shop/customer-box.tsx`, `lib/shop/find-customer.ts`): it lists customers with
    their IDs, and a tap picks one. A name typed there is never saved as an ID (`looksLikeId`).
    **Grip has three answers there** (the owner's rule, 31 December 2026; `lib/shop/grip.ts`): the
    customer's rating; a dash on classic skis with none, grip wax or not; NA on skate skis only. The same in Compare and the Excel file.
    A customer is asked about grip only when the shop put grip wax on (the owner's answer, same day), so a
    glide-only classic job keeps its dash: do not offer to ask everyone.
    **Venue says Waiting** until the customer rates it (`WAITING`, the owner's request, same day); a dash means rated, no place given.
    Its chart has no Later day (a shop never records a day 2), Kick (the rating page never asks), Strava, Pace, Skier's glide or Skier's grip column either (`SHOP_HISTORY_SET`, the owner's call),
    and leads with Customer, Customer ID and Transaction number (`shopNumbers`). Its Filter fold is in the order the owner drew (31 December 2026): Rated
    (`byRated`, filtered after the read), Waxed by, Technique, Kind, then Period above Venue, and no Organization.
    **Venue and Snow temperature there filter what the chart shows** (`byShown`, `place`): a shop's job has neither of its own, so
    asked of the database they found nothing. A new filter for shops must ask where its column's value comes from. **Rated**, before Glide, is Y or N:
    whether the customer has answered, not whether the job holds a rating. Its columns are saved
    under their own key, `wax.shopHistoryChart`.
  - **Wax the same way again asks for the next customer** (the owner's request, 30 December):
    `from` rides through every step of choosing one, and only the skis and the Transaction number are not copied.
  - **A customer waxed for before starts on "Choose the skis"** (the owner's request, 30 December), even with one
    pair, and on Wax the same way again: they may have brought another. Only a Ski ID, or a ski
    label scanned where that is switched on, picks the pair; a first job starts on their only one.
  - The shop's form is also its Edit. An older job with a day and a place keeps the full
    form, or its place and conditions would be lost. An edit carries ratings through hidden
    boxes, so step 3's answers survive one.
- **Step 3, the customer's rating, is built** (`20261308000000`, `label_ratings`,
  `lib/labels/rating.ts`, `s/[code]/rate.tsx`): whoever scans a shop's label may rate the
  first day, glide (and grip, when there is grip wax), with no account.
  - **Once for each wax job, and never changed**, by the shop either: the table grants only
    reading, and a new label for the same job does not open it again. `label_rate()` is the
    only way in; it refuses the shop itself and any account not ticked Shop. The advisor
    flags it as callable by anyone: intended.
  - **The shop, signed in, sees the same questions with Send switched off** (`preview`, the owner's request, 31 December 2026), on a
    rated wax too, or its Preview the rating screen button would open none.
  - The page says only that a wax was rated, never what was said. The answer is also the
    job's own rating, so History and the spreadsheet have it, **in place of any older one**
    (`20261309000000`: "Customer's rating is the important one"); `keepCustomerRating` holds it
    through an edit.
  - **The temperature is what Insights needs and a shop cannot know** (the owner's request, 30
    December 2026; `20261311000000`): a day and a listed place fill it in while the customer watches
    (`lookUpDay`), and otherwise, or if it felt different, they type it. A rating's air with no snow
    beside it is the customer's own figure, and the wax job says so (`ratedLine`). All optional: a
    rating without it is still worth having.
  - **The day starts on Today, so a place alone fetches the temperature** (the owner's point, same day: they
    rated Lake Louise with no day tapped, and nothing was looked up). The place is optional: one on our ski
    area list, or a town by name (`lib/venues/town.ts`, Open-Meteo's names, Canada's first). The page names the
    place and day it found; one it cannot find is kept as words. **A tap on the chosen day must still do something** (the
    owner took Today for broken, 31 December 2026): it goes on to Where?, and a day with no other choice is words.
    A province typed by itself lists its places to tap (`placeChoices`), and is never a namesake town: "Yukon"
    found Yukon, Oklahoma. The open page never uses the map
    search: it allows one request a second, and strangers would use it up. When the weather
    service refuses the server, the visitor's phone asks it, as `DeviceForecast` does.
  - **Rating needs a signal, and the page says to scan again at home** (the owner's question and yes, 31 December 2026). The
    QR code is only a link, and a phone that never opened the page has nothing saved from us, so it cannot open offline. Keeping
    an unsent rating on the phone was offered and left out: it helps only somebody who opened the page with a signal.
  - The weather stays beside the rating, never on the label's page: that shows what the wax
    was chosen for. Insights reads it there (`withCustomerDay`) for a job with none of its own.

- **The live shop test account is the owner's demo shop: keep its data** (their word, 30
  December 2026). Five made-up customers and 80 made-up wax jobs, transaction numbers TEST-001
  to TEST-080, 30 October to 26 December 2026, each with a customer's rating and weather.
  Mostly skate and glide only, as a shop waxes; eight classic jobs have grip wax. Its techs are the two on its staff
  list, and every job with a name has one of theirs (31 December 2026). Never clear them
  as test data. They were written straight into the live database, so no file here makes them again.
