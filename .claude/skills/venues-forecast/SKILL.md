---
name: venues-forecast
description: "The venue search (our own ski area list, then OpenStreetMap), its one request a second, the words each country uses, the Venues chart, shared venues, and the Open-Meteo forecast: refusals, the device asking instead, and Canada's own model. Load when touching lib/venues/, lib/weather/, DeviceForecast, or when a place is not found or a temperature looks wrong."
---

# Venues and the forecast

- **Venues is a `DataChart`** (the owner's request, 29 December 2026;
  `lib/venues/chart.ts`, `venues-chart.tsx`): yours and shared in one chart,
  filtered on the page. Home sits second so Make home is in view on a phone.
  Hidden ones show only with Hidden ticked, where Show again is. Its Filter
  has Country and Region (the owner's request, same day; Region was Province or state), read from
  each venue's Area by `placeOf`; only places in the list are offered. **Country and Region are columns too** (30
  December 2026), read the same way, never stored: an Area abroad is always town, region, country (`detailOf`).
- **Venues the admin adds are shared; everyone else's are their own.** A
  trigger (`share_admin_venue`) clears `user_id` on an admin's insert, and a
  second insert policy allows exactly that. It follows the admin role, not an
  address; the owner's own account is the one admin today.
  The admin can also delete a shared venue (Venues page, two taps); a
  security-definer trigger (`keep_venue_name`) first copies its name onto
  every session that named it, other users' included, as `venue_label`.

## Venue search (OpenStreetMap)

- **"Town, XX" must find every listed area** (a test tries all of them): the first
  version knew "British Columbia" but not "BC". An empty answer in the province asked
  for is looked for in the others (`findElsewhere`), as the owner once sought Fernie
  in Alberta. A row whose trails are not on the map says in a comment what its pin is.
- **Our own list of Canadian ski areas is searched first** (the owner's yes,
  29 December 2026; `lib/venues/ski-areas.ts`, the rows in
  `ski-areas-canada.ts`), and the whole map only when it has nothing or the
  skier taps Not here? Search the whole map (`wide=1`). It is code, not a
  table: nothing on Venues shows an area until somebody adds it. **Every
  position is from OpenStreetMap** (its search, or the mapped trails nearby),
  which allows this with the credit on the page; the height is looked up at
  the search, as for any result.
  OpenSkiMap was only a checklist of names: 107 of its 165 named Canadian
  areas come from Skimap.org, whose terms are unknown, so take nothing else
  from it. An area with neither a named place nor trails on the map was left
  out rather than put at its town. Nordic Pulse's list is not to be copied
  without its permission. Add an old name or a club to `also`.
- **Nominatim allows one request a second.** The search once sent five at
  once; from Vercel's shared servers the extras were refused, and a refused
  search reads as "nothing found". `osmSlot()` in `lib/weather/forecast.ts`
  queues every Nominatim call a second apart, so a search takes several
  seconds and the Search button says "Searching…". Add words to the search
  only knowing each costs a second.
- **Nominatim matches names, not what a place is.** "Rossland" never finds
  Black Jack Cross Country Ski Club, so the search also looks around the
  first resort or town found (`anchorOf`, a bounded viewbox, about 40 km)
  for "ski", "nordic" and "cross country" in English, keeping only places that are ski
  places by kind. So **each country is asked in its own words**
  (`lib/venues/ski-words.ts`, the owner's idea, 30 December 2026), and `[landuse=winter_sports]` finds what the map
  marks as a ski area in any language, mostly downhill. Add a word only after trying it on the real map: many
  obvious ones find nothing. "Nordic" in a Nordic country is not skiing: Vestmarka was listed under a bible museum.
  Cross-country trails mapped only as lines, with no named centre (common in Japan and parts of the Alps), are
  still not found. **The same place under every town means the reach is too wide or the word too general** (the owner's
  report, 30 December 2026: a skills park). `kindFromName` drops skills parks and Alpine "ski clubs", which are downhill;
  `nameWithTown` gives a bare "Langlaufzentrum" its town; a building counts only when named a biathlon arena.
  To try the search, call `searchPlaces` for several neighbouring towns, not one. **The town searched for leads the ski areas**
  (`markTown`, the owner's yes, 30 December 2026: Seefeld in Tirol was ninth). "Downhill" only where the map's tags or a
  lift in the name say so (`kindFromTags`); most ski areas say neither, so a line above the list explains, and none is
  guessed. A place 10 km or more from the town says how far (`away`), and comes after the town; in the Alps nothing past
  15 km is listed (`nearbyKm`), or the same few places repeat for every town. At most eight nearby places, or they push the one searched for off the list.
  OpenStreetMap's Overpass API (trails by tag, any language) was tried that day from two public servers: every
  request was refused, timed out or found nothing, so it is no good for a search somebody waits for.
- **A place named exactly as searched comes first** (`isTheOne`, 29 December
  2026), but never a town, a peak or a lake: "Rossland" is typed to find its
  ski club. The map has only a place's current name: "Hardwood Hills" does not
  find Hardwood Ski and Bike.
- **Open-Meteo refuses a burst of requests (429).** Every page view once
  fetched the forecast afresh, and from Vercel's shared servers Today showed
  "The weather service refused the request (429)". `fetchHours` now caches
  the answer for 15 minutes (`cache: "force-cache"`, `next.revalidate` 900;
  Next keeps only a 200), shared by every screen and skier for that venue,
  and tries a busy refusal once more after a short pause. That was not enough:
  from Vercel the refusals lasted hours. **The owner chose the lasting fix:
  the skier's device asks instead** (`20261243000000`). When the server is
  refused (`ForecastError.refused`), `forecastFor` returns a `deviceUrl` and
  the screen shows `DeviceForecast`, which fetches it in the browser (its own
  address, its own allowance) and hands the reply to `saveDeviceForecast`;
  that checks the address and the reply's shape (`isOpenMeteo`) and keeps it
  in `device_forecasts` for that account only, an hour (`readDeviceForecast`,
  read first by every `forecastFor`). The device asks two weeks back
  (`DEVICE_PAST_DAYS`), so Record a wax job and the saves find it too. It
  asks by itself once per address every two minutes, then offers Try again,
  so a reply the server cannot use never loops. A new screen showing a
  forecast error must render `DeviceForecast` when `deviceUrl` is set.
  For the temperature now at Today's location, use `loadForecastNow` (`lib/weather/now.ts`), a shop's too: Insights' red
  line and Days similar to today share it, so they agree with Today.
- **A venue in Canada asks for Canada's model** (`gem_seamless`, `inCanada` in
  `lib/weather/canada.ts`; the owner's yes, 29 December 2026). Open-Meteo's
  own choice for the Rockies was the American HRRR, near its northern edge:
  about +3 °C at Canmore on a −7 °C morning, when Canada's model said −7.3.
  Elsewhere the choice is left to Open-Meteo. A forecast is a model's figure,
  not a thermometer's. To compare models, add `models=a,b,c` to the request
  (api.open-meteo.com is on this environment's allowed hosts; a 429 there is
  the shared address, so try again).
- To test the search from a session: `NODE_USE_ENV_PROXY=1
  NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt npx tsx` a script calling
  `searchPlaces`; plain Node fetch ignores the proxy.
