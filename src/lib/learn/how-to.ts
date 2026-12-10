// "How to use My Wax Planner": the in-app guide (Learn → How to use) and the
// shareable copy are written from this one text, so they cannot drift apart.
// Keep it brief and in the words on the buttons; update it with the screens.

export type GuideSection = { id: string; title: string; intro?: string; steps: string[] };

export const GUIDE: GuideSection[] = [
  {
    id: "start",
    title: "Getting started",
    intro: "A short checklist on Today walks you through these the first time.",
    steps: [
      "Forgot your password? On the sign-in screen tap Forgot password?, enter your email and open the link you're sent on the same device and browser. It opens Set a new password. To change it while signed in: Account → Change password.",
      "Choose how you wax in Account: Guide me (the app suggests waxes and walks you through them) or I know what I'm doing (you enter your own).",
      "Pick your Home Venue. Its forecast and conditions are on Today.",
      "Add skiers you wax for, if any. The line under Today's title shows who you're waxing for; tap the photo to pick someone else. Give each skier a photo on their page in Account (and yourself one under Your Preferences): it shows, with the name under it, wherever you pick whose skis.",
      "Add your skis in Wax box → Skis. A known maker's logo appears beside each pair.",
      "Tap Chart at the top of Wax box → Skis for a table of every pair (it opens on Everyone; tap a skier's photo for theirs): the skier, when it was last waxed, and the glide and grip layers put on. Tick more columns under Columns, and tap a heading to sort. The app remembers List or Chart, and your columns, on this device.",
      "Add your waxes in Wax box → Add a wax: search the shared list, tick every wax you have (your ticks stay while you search again), then tap Add once. Tick the tools you own in Wax box → Tools.",
      "Put the app on your home screen: in Chrome on an iPad or iPhone, tap Share, then Add to Home Screen; on Android, tap ⋮, then Add to Home screen or Install app. It opens like an app, with the blue wax-drop icon.",
    ],
  },
  {
    id: "today",
    title: "Today",
    steps: [
      "The air temperature is the big number. The coloured band under it runs green, blue, violet, yellow, red, coldest to warmest, as wax tins are coloured, and the marker shows where today falls. Tap the temperature for the full forecast.",
      "Check Location, at the top of the same panel. Change it if you're skiing somewhere else today; tomorrow starts at home again.",
      "Open Today's Skiing Conditions, check the snow (temperature, snowball test, type, track) and save. Starting a wax session and recording a wax job both need this first; until then their buttons are greyed. Keep the estimated temperature if you can't measure it; type your reading if you can, and waxes with a snow range are matched on snow. Not sure which snow type? The line under the pull-down describes the one picked, and Learn → Glossary lists all eight. Clear today's conditions goes back to the forecast's estimate.",
      "Sessions under way, and skied ones waiting for a rating, are on the Sessions tab. Tap one to open it.",
    ],
  },
  {
    id: "plan",
    title: "Start a new wax session (the app suggests)",
    steps: [
      "On Today, tap Start a new wax session.",
      "You go straight to choosing your skis, with Today's location and snow (save Today's Skiing Conditions first: the button waits for them). ← Change conditions, on the skis screen, lets you adjust where, when and the snow for this session.",
      "Choose the pair of skis (or Classic or Skate, for skis not in your list), Recreational or Race and the glide wax type, then tap RECOMMEND. It stays greyed until every choice is made, and the line under it says what is left. Same as last time, above the choices, fills them in from the skier's last session in one tap; check them, then tap RECOMMEND. If you have named wax boxes, Wax box picks which one the app suggests from; All my waxes uses every wax you own.",
      "Read the plan: the waxes from your box and why. The line under Your plan says which temperature they were matched on: the air, unless you measured the snow and saved it in Today's Skiing Conditions. On a glazed track, or in sun near freezing on classic, an advice line under it says what to consider; it does not change the waxes picked. Your wax for each layer is marked Best match when its range covers the session's low and high air temperature, or Close fit, with a line on where it falls short (for example, a bit warm for today's low); up to two more from your box follow. A wax you marked Discontinued gives way to an equal one and says to use it sparingly. When nothing in your box covers today, the plan lists waxes from the shared list that do, with Have it? Add it to your box. Your choices fold into one line above it; tap Change to adjust them and RECOMMEND again. Tap Use this plan to save it.",
      "Wax with the Wax step by step list: tick each step as you go, and the bar above it fills. The next step is tinted blue, with its How? open: what a technique such as corking in or a horsehair brush means and how to do it. When you're done, tap the blue I'm Done Waxing, which stays at the bottom of the screen while you scroll.",
      "After skiing, tap I'm Done Skiing. Rate it now or later.",
      "Sessions under way are on the Sessions tab; tap one to carry on. New sessions always start on Today. To delete one, tap the X on its row, then Delete.",
    ],
  },
  {
    id: "record",
    title: "Record a wax job (you choose the waxes)",
    steps: [
      "Set Today's location and Today's Skiing Conditions first; the button stays greyed until you do.",
      "On Today, tap Record a wax job (or Record a missing wax job, in Guided mode).",
      "The date, time and venue start as now and Today's location, folded into one line at the top; tap it to change them. The forecast card follows them.",
      "Choose the skis (needed when the skier has a pair of that technique, so the job shows on the pair), then add each layer with + Glide layer or + Grip layer: its role, the wax (only waxes for that layer are offered), method and temperature. Each layer then folds into one row with its wax's tin colour; tap Edit to change it.",
      "Skis not listed? Tap + Add a pair of skis to the list, under the Skis list. And if you leave the page before saving, your wax job is kept: it is restored when you come back the same day.",
      "Wax not in your box? Tap + Add a wax to the list, under the layer's wax: search for it and tap Add & use, or add a new one by maker, name and type. It goes into your Wax box too.",
      "Glide Finish is folded too, as it is optional: tap it, then tap the finish steps in the order you did them. Then Save, at the bottom of the screen. You're back on Today with the job ready to ski.",
      "Skied on an earlier day and didn't record it? Under When did you ski? at the top, tap Yesterday, or Earlier… and pick the day, up to 14 days back, then Morning or Afternoon; the weather card shows that day's. Today's Skiing Conditions aren't needed: add the snow you found under Actual Conditions on the day. While Today's buttons are greyed, Record a wax job from an earlier day, at the bottom of Today, opens it. After Save you rate it straight away.",
    ],
  },
  {
    id: "later",
    title: "Wax for a future ski",
    steps: [
      "Waxed skis for a day you don't know yet? On Today, tap Wax for a future ski. No location or Skiing Conditions are needed.",
      "Enter when you waxed, the skis and what went on, then Save. It waits on the Sessions tab under Waxed, not skied on yet, and the Skis chart shows it as the pair's last waxing.",
      "On the day you ski it, set Today's location and Skiing Conditions, open it on the Sessions tab and tap Skied today. It takes that day's location and forecast; after skiing, tap I'm Done Skiing and rate it.",
      "Waxed the pair again before skiing it? The older job drops off the Sessions tab by itself.",
      "Skied on it already and didn't record it? Open it and tap Skied on another day, then follow the steps under Rate a session for a day recorded afterwards.",
    ],
  },
  {
    id: "rate",
    title: "Rate a session",
    intro: "Rating is what teaches the app what works for you.",
    steps: [
      "After skiing, tap I'm Done Skiing on the session, or open it from the Sessions tab, where one waiting for a rating is green. The rating page shows its photos and How did it go?.",
      "Under How did it go?, rate the glide (and grip and kick for classic), and how long the wax lasted, 1 to 5. Under Glide and Grip you can also say whether it was faster, or gripped best, in the track or out of it; tap again to clear. The app's suggestions use all of them: a wax that lasted well, or a grip wax that held without slipping or icing, is picked more often in similar snow. In or out of the track counts a little: a classic plan favours waxes that worked better in the track, a skate plan those that worked better out of it.",
      "If you changed a wax, tap I changed something and pick what went on instead.",
      "If the snow or the weather wasn't as forecast, tap Different: answer the snow questions, and correct the air temperature and wind, which start at the forecast's figures.",
      "Add notes and tap Save, the last thing on the page. You're back on Today; the rated session is in History. Another pair waiting? Tap Rate the next one there to go straight to it.",
      "Skiing on the same wax another day, without re-waxing? On Today, tap Record on skis previously waxed and pick the pair: the pairs waxed in the last 10 days for the skier picked are listed (save Today's Skiing Conditions first). The skier photos at the top switch to another skier, as on Today. Picked the wrong pair? Tap ← Back on its session, or Undo under Picked today on that list. Or tap Skied on this wax again, not re-waxed on a past session. Each day gets its own conditions and rating, and History marks it Day 2, Day 3 and so on.",
      "Skied a few days ago and didn't record it? On Record on skis previously waxed, pick the day under When did you ski?, up to 14 days back, then the pair. Choose morning or afternoon and where, check the snow that day (it starts from that day's weather), and tap Save and rate it. Today's Skiing Conditions aren't needed. The days on that wax are numbered in date order, so a day recorded late takes its place.",
    ],
  },
  {
    id: "box",
    title: "Wax box",
    steps: [
      "Add a wax: search the shared list, tick each wax you have, and tap Add to put them all in your box at once. Type one in below the list only if it isn't there.",
      "Your waxes are grouped by type, and each group starts folded: tap a heading to open it.",
      "A small label beside a wax says Fluoro-free, Low fluoro or High fluoro. When adding a wax, Fluoro starts on Don't know; the Fluorocarbon type sets it to High fluoro.",
      "Tap a wax to set how much is left; anything low or empty is on the Shopping list, the last fold of the box. There, tap Bought it once you have a new one: it is marked Full and leaves the list.",
      "A wax its maker no longer sells (taken off the market, reformulated or renamed): open it and tick Discontinued. It still shows in your box and is still suggested while you have some; on the Shopping list it says to find a replacement.",
      "Account → Your Preferences has three Suggestions settings: Hide discontinued waxes (they are no longer suggested), Fluoro-free only (no fluoro wax in any plan, as in a race plan) and Suggest waxes from brands I don't own (turn it off to see waxes to buy only from brands already in your box). Tap Save. A plan says under Your plan which settings it used.",
      "To keep waxes apart, such as a race box or a travel kit, open My wax boxes on Wax box and add a box by name; Rename and Delete are beside each one. Then open a wax and tick the boxes it is in under In boxes. Deleting a box keeps its waxes.",
      "Add a photo of the container so you can spot it on the list: Take a photo opens the camera, Choose a photo your library. You can add one while adding the wax, too. On the wax's page it saves as soon as you pick it; Save and return to my wax box, at the bottom of the wax's page, saves your notes and takes you back.",
      "Grip waxes (and some glide waxes) have a second range for old or transformed snow. Suggestions use it on old snow.",
      "Suggestions match the temperature range printed on the wax with the forecast's air temperature. If you know a wax's snow range, add it in Your snow range (optional): it's used on days you measure the snow.",
      "The iron temperature comes from the maker where they publish one. Where they don't, enter your own under Your iron temperature on the wax's page. A plan shows it beside each wax that is ironed.",
      "Ranges read warmer end first, as on the packaging: −1 to −10 °C.",
      "The waxing steps are written for the tools you tick in Tools. With a nylon or horsehair roto brush, the roto does the brushing in place of a hand brush, and a wax is never brushed twice. A long-hair wool roto, a roto fleece or a polishing roto buffs a liquid glide in after it dries.",
    ],
  },
  {
    id: "venues",
    title: "Venues",
    intro: "Forecasts are for the venue you pick, never for where your phone is.",
    steps: [
      "In Venues, tap Add a venue. Choose the country and province or state, then search.",
      "Search a ski area's name, or just the nearest town or resort: Rossland finds Black Jack Cross Country Ski Club. A search takes a few seconds.",
      "Places found that way say near the town on their line. Tap Use, check the details and save.",
      "Venues you add are yours alone. Shared venues are everyone's; Hide takes one off your lists, and Show again brings it back.",
      "To delete your own venue, tap Delete, then Delete again. Sessions there keep the venue's name.",
    ],
  },
  {
    id: "admin",
    title: "For the admin",
    steps: [
      "Venues the admin adds go on the shared list for every user. A shared venue added by mistake can be deleted (Delete, then Delete again); everyone's sessions there keep its name.",
      "To invite someone, open Account → Invitations, add their email address, then tap Copy link and send it to them.",
      "They open the link, tap New here? Create an account, and use the address you added. Any other address is refused.",
      "To share one of your waxing notes with every user, open it on Learn and tap Publish to all users. Unpublish takes it back.",
      "To give a shared wax a picture for everyone, open it in your Wax box and use Picture for everyone. Use your own photo, not one from the maker's website. Everyone sees it when they search for the wax, and in their box until they add their own.",
    ],
  },
  {
    id: "notes",
    title: "My waxing notes",
    intro: "Your own short articles on the Learn tab. Only you see them.",
    steps: [
      "On Learn, the Notes tab is your own notes, the Videos tab the video library, and the Glossary tab the words of waxing explained, A to Z. On Notes, tap Write a note. Pick a section (Waxing instructions, Notes on products, How-to, Accommodation, Restaurants, Shops or Other), give it a title and write it.",
      "Tap Save. Your notes are listed under their sections, newest first; tap one to read it.",
      "On a note, tap Edit to change it, or Delete, then Delete again, to remove it.",
      "Notes the admin publishes for everyone appear under Shared by the admin, to read.",
    ],
  },
  {
    id: "history",
    title: "History",
    steps: [
      "History lists rated sessions only, as a chart; one under way, or skied and not rated yet, is on the Sessions tab until you rate it. Tap a heading to sort, tap a row to open the session, and choose more columns under Columns. On a phone, turn it sideways to see more. It opens on Everyone; tap a photo above Filter to see one skier's sessions.",
      "Filter is a list of tick boxes: tick two in one group for either of them (two venues, say), and every group you tick must match. Days similar to today, inside Filter, ticks today's snow. Tap Apply Filter.",
      "Open a past session to Share a summary (a picture or PDF, never with names or skis) or Copy to other skis.",
      "Wax the same way again starts a new wax job with its waxes, to adjust and save; Skied on this wax again, not re-waxed rates a later day on the same wax (from the day after); Edit this record corrects it.",
      "Compare puts two to four sessions side by side; Insights shows which waxes worked at which temperatures, how each wax held up over days skied without re-waxing, how long each wax lasted and, for grip, how the kick felt.",
      "Download as spreadsheet gives you every session as a CSV file.",
      "To delete a session, tap the X on its row, then Delete. Keep changes your mind.",
    ],
  },
];
