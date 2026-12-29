// "How to use My Wax Planner": the in-app guide (Learn → How to use) and the
// shareable copy are written from this one text, so they cannot drift apart.
// Short on purpose (the owner's call, 28 December 2026: "No one will read
// it"): how to do the main things, in the words on the buttons. What a screen
// already says for itself stays off this page. how-to.test.ts holds the length.

export type GuideSection = { id: string; title: string; intro?: string; steps: string[] };

export const GUIDE: GuideSection[] = [
  {
    id: "start",
    title: "Getting started",
    steps: [
      "Pick your Home Venue. Today then shows its forecast.",
      "Add your skis in Wax box → Skis, your waxes in Wax box, and the tools you own in Wax box → Tools.",
      "Wax for others? Add them under Skiers in Account. On Today, tap the photo to change who you're waxing for.",
      "Choose Guided mode (the app suggests waxes) or Expert mode (you choose). Tap the mode at the top of Today to switch.",
      "Put the app on your home screen. iPhone or iPad: tap Share, then Add to Home Screen. Android: tap ⋮, then Add to Home screen.",
      "Stuck, or found a mistake? Tap Feedback on this page, at the foot of any page.",
    ],
  },
  {
    id: "today",
    title: "Today",
    steps: [
      "The big number is the air temperature. Its band runs green, blue, violet, yellow, red, from coldest to warmest. Tap it for the full forecast.",
      "Skiing somewhere else? Change Location. Tomorrow it goes back to your Home Venue.",
      "Save Today's Skiing Conditions before you wax: tap Use these to accept the forecast's estimate, or open it and enter what you found.",
    ],
  },
  {
    id: "plan",
    title: "Get a wax suggestion",
    steps: [
      "On Today, tap Start a new wax session (What would the app suggest? in Expert mode). For a later day, pick it under When will you ski? first.",
      "Choose your skis, Recreational or Race, and the glide wax type, then tap RECOMMEND.",
      "The plan starts with your glide wax and, for classic, your grip wax. Best match covers the whole session's temperatures; Close fit falls a little short.",
      "Tap Start waxing and tick off each step. Not following the steps? Tap Log what I used instead.",
      "Tap I'm Done Waxing, go skiing, then tap I'm Done Skiing. Until it's rated, the session is on the Sessions tab.",
    ],
  },
  {
    id: "record",
    title: "Record your own waxing",
    steps: [
      "On Today, tap Record a wax job (Record a missing wax job in Guided mode).",
      "Choose the skis, add each glide and grip layer, then tap Save.",
      "Skied on an earlier day? Tap Yesterday or Earlier… under When did you ski?, up to 14 days back.",
      "Waxed, but don't know when you'll ski? On Today, tap Not sure yet under When will you ski?. On the day, open the job on the Sessions tab and tap Skied today.",
      "Skiing again without re-waxing? On Today, tap Record on previously waxed skis and pick the pair. Each day gets its own rating.",
    ],
  },
  {
    id: "rate",
    title: "Rate a session",
    intro: "Your ratings teach the app what works for you.",
    steps: [
      "Tap I'm Done Skiing, or open a green session on the Sessions tab.",
      "Rate the glide, the grip (classic) and how long the wax lasted, from 1 to 5.",
      "Tap I changed something if you used another wax, or Different if the snow or weather wasn't as forecast.",
      "On Strava? Paste the activity's link, and type in your pace. The app never reads your Strava account.",
      "Tap Save. The session moves to History.",
    ],
  },
  {
    id: "box",
    title: "Wax box",
    steps: [
      "To add a wax, type its name in the search and tap the +. If it isn't on the list, tap Add a wax and type it in.",
      "Tap a wax to set how much is left, add a photo or notes, or mark it Discontinued.",
      "Low and empty waxes go on the Shopping list, at the foot of the box. Tap Bought it when you have a new one.",
      "Keep a race box or travel kit? Add it under My wax boxes, then tick it on each wax. A plan can use just that box.",
      "To leave out fluoro waxes, discontinued waxes or brands you don't own, use the Suggestions settings in Account → Your Preferences.",
    ],
  },
  {
    id: "history",
    title: "History and Insights",
    steps: [
      "History lists every rated session. Tap a row to open it, a heading to sort, or Columns to choose what shows. On a phone, turn it sideways.",
      "Use Filter to narrow the list. Days similar to today finds what worked in the same snow.",
      "Open a session to Share it, copy it to other skis, or tap Wax the same way again.",
      "Insights shows which waxes work best for you, and at which temperatures. Compare sessions puts two to four side by side.",
      "Download as spreadsheet gives you everything in a file.",
    ],
  },
  {
    id: "venues",
    title: "Venues",
    steps: [
      "In Account → Venues, tap Add a venue and choose the country and province or state.",
      "Search for the ski area or the nearest town, then tap Use and save. A search takes a few seconds.",
      "Venues you add are yours alone. Hide takes a shared one off your lists.",
    ],
  },
  {
    id: "organizations",
    title: "Teams, trips and races",
    intro: "For coaches, wax techs, clubs and shops. No Team tab? Change who you wax for in Account → Your Preferences.",
    steps: [
      "On the Team tab, tap + New organization, then add its skiers and their skis. You can paste rows from a spreadsheet.",
      "Add wax techs and other helpers under Staff, so they stay out of the skier lists.",
      "Tap + New trip or race, then add skiers from an organization or one by one.",
      "On the trip's page, tap + Record wax jobs as a spreadsheet to enter a day's waxing for everyone.",
      "Suggest for everyone fills the empty rows for that day's weather. Tick rows to give several skiers the same wax.",
    ],
  },
  {
    id: "feedback",
    title: "Ask a skier for feedback",
    intro: "The skier opens a link on their phone. They don't need an account.",
    steps: [
      "Once they agree, tick May be asked for feedback on the skier's page in Account.",
      "Open their wax job and tap Request feedback, then Share, Copy link or QR code. The link works once, for 14 days.",
      "For a whole day of a trip, tap Ask the skiers for feedback on the trip's page.",
      "Their answer shows on the wax job, and becomes its rating if you hadn't rated it.",
    ],
  },
  {
    id: "notes",
    title: "Learn",
    steps: [
      "Notes are your own short articles, and only you see them. Tap Write a note.",
      "Videos has waxing videos, and Glossary explains the words of waxing.",
    ],
  },
  {
    id: "password",
    title: "Your password",
    steps: [
      "Forgot it? On the sign-in screen, tap Forgot password?. Open the emailed link on the same device and browser. No email? Look in spam.",
      "To change it, go to Account → Change password.",
    ],
  },
  {
    id: "admin",
    title: "For the admin",
    steps: [
      "Account → Admin has the counts, people's feedback, invitations and wax details.",
      "To invite someone, add their email under Invitations, then tap Copy link and send it to them. They must sign up with that address.",
      "Venues you add are shared with everyone. To share a note, open it and tap Publish to all users.",
    ],
  },
];
