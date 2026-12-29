// Feedback on a page (the owner's request, 22 December 2026): what the form at
// the foot of each page asks. Each page has a name, a question and a few things
// to be specific about. A new screen needs a line here; a page with none falls
// back to "This page", and a test names any screen that would.
//
// The key is saved with the feedback: change a name or a topic freely, never a key.

export const KINDS = ["problem", "confusing", "idea", "praise"] as const;
export type Kind = (typeof KINDS)[number];
export const KIND_LABELS: Record<Kind, string> = {
  problem: "Something's wrong",
  confusing: "Hard to understand",
  idea: "An idea",
  praise: "I like this",
};

export const MAX_MESSAGE = 2000;

export type FeedbackPage = { key: string; name: string; ask: string; topics: string[]; match: RegExp };

const ID = "[^/]+";
const at = (path: string) => new RegExp(`^${path}$`);

/** First match wins, so a fixed address (/history/compare) comes before one with an id (/history/<id>). */
export const PAGES: FeedbackPage[] = [
  { key: "today", name: "Today", match: at("/"), ask: "What would make Today better?", topics: ["Weather", "Today's Skiing Conditions", "Choosing a skier", "Starting a wax job"] },
  { key: "plan-conditions", name: "Plan: conditions", match: at("/plan/start"), ask: "What would make setting the conditions easier?", topics: ["Location", "Weather", "Snow questions"] },
  { key: "plan", name: "Plan a wax session", match: at(`/plan/${ID}`), ask: "Did the suggested waxes make sense?", topics: ["Choosing skis", "Glide suggestion", "Grip suggestion", "Waxes to buy", "The steps"] },
  { key: "sessions", name: "My Sessions", match: at("/plan"), ask: "What would make your sessions easier to follow?", topics: ["Finding a session", "What to do next", "Deleting"] },
  { key: "copy", name: "Copy to other skis", match: at(`/session/${ID}/copy`), ask: "How did copying to other skis go?", topics: ["Choosing skis", "What was copied"] },
  { key: "share", name: "Share a summary", match: at(`/session/${ID}/share`), ask: "What should the summary say?", topics: ["What it includes", "Sending it"] },
  { key: "session", name: "A session", match: at(`/session/${ID}`), ask: "What would make waxing, skiing and rating easier?", topics: ["Wax step by step", "Changing a wax", "Rating", "Photos", "Strava and pace"] },
  { key: "carry-day", name: "Skied on another day", match: at("/carry/day"), ask: "How did recording that day go?", topics: ["The day and time", "The weather", "The snow"] },
  { key: "carry", name: "Record a ski on previously waxed skis", match: at("/carry"), ask: "Did you find the skis you were looking for?", topics: ["The list of skis", "Choosing the day"] },
  { key: "record", name: "Record a wax job", match: at("/history/new"), ask: "What would make recording a wax job quicker?", topics: ["When and where", "Weather", "Choosing skis", "Choosing waxes", "Glide Finish"] },
  { key: "compare", name: "Compare sessions", match: at("/history/compare"), ask: "What would you like to compare?", topics: ["Choosing sessions", "The table"] },
  { key: "insights", name: "Insights", match: at("/history/insights"), ask: "What would you like to learn from your sessions?", topics: ["A chart", "Glide", "Grip", "Pace"] },
  { key: "edit-session", name: "Edit session", match: at(`/history/${ID}/edit`), ask: "What did you want to change?", topics: ["Waxes", "Ratings", "Conditions"] },
  { key: "session-record", name: "A session in History", match: at(`/history/${ID}(/rate)?`), ask: "What would make this record more useful?", topics: ["Ratings", "Waxes", "Conditions", "Photos"] },
  { key: "history", name: "History", match: at("/history"), ask: "What would make your history easier to use?", topics: ["The chart", "Columns", "Filter", "Spreadsheet"] },
  { key: "add-wax", name: "Add a wax", match: at("/wax-box/(add|scan)"), ask: "Did you find the wax you wanted to add?", topics: ["Searching", "A missing wax", "Typing one in"] },
  { key: "add-skis", name: "Add skis", match: at("/wax-box/skis/new"), ask: "What would make adding skis easier?", topics: ["Classic and grip type", "Something to record"] },
  { key: "ski", name: "A pair of skis", match: at(`/wax-box/skis/${ID}`), ask: "What else should a pair of skis show?", topics: ["Its details", "Something to record"] },
  { key: "skis", name: "Skis", match: at("/wax-box/skis"), ask: "What would make your skis easier to keep track of?", topics: ["The list", "The chart", "Choosing a skier"] },
  { key: "tools", name: "Tools", match: at("/wax-box/tools"), ask: "Is a tool missing, or hard to find?", topics: ["A missing tool", "Condition"] },
  { key: "wax", name: "A wax", match: at(`/wax-box/${ID}(/edit)?`), ask: "Is anything about this wax wrong or missing? Please name the wax.", topics: ["Temperatures", "Snow types", "Iron temperature", "Photo"] },
  { key: "wax-box", name: "Wax box", match: at("/wax-box"), ask: "What would make your wax box easier to use?", topics: ["Searching", "Named boxes", "Amounts", "Shopping list"] },
  { key: "team", name: "Team", match: at("/team"), ask: "What does your team, club or shop need here?", topics: ["Trips and races", "Organizations"] },
  { key: "skier-feedback", name: "Skier feedback", match: at(`/trips/${ID}/feedback`), ask: "How is asking your skiers for feedback going?", topics: ["Making links", "Sending links", "The answers"] },
  { key: "trip-jobs", name: "Record wax jobs", match: at(`/trips/${ID}/jobs/new`), ask: "What would make recording for a whole team quicker?", topics: ["The grid", "Suggestions", "Copying waxes"] },
  { key: "trips", name: "Trips and races", match: /^\/trips(\/|$)/, ask: "What would make trips and races easier to run?", topics: ["Details", "Skiers", "Wax jobs"] },
  { key: "organizations", name: "Organizations", match: /^\/account\/organizations(\/|$)/, ask: "What does your team, club or shop need here?", topics: ["Skiers", "Staff", "Spreadsheet entry", "Logo"] },
  { key: "note", name: "A note", match: /^\/learn\/notes\//, ask: "What would make notes more useful?", topics: ["Writing", "Finding a note"] },
  { key: "how-to", name: "How to use", match: at("/learn/how-to"), ask: "What did you look for and not find?", topics: ["Missing", "Unclear", "Out of date"] },
  { key: "learn", name: "Learn", match: at("/learn"), ask: "What would you like to learn about?", topics: ["Notes", "Videos", "Glossary"] },
  { key: "video", name: "A video", match: /^\/learn\//, ask: "Was this video useful?", topics: ["The video", "The notes under it"] },
  { key: "venues", name: "Venues", match: /^\/venues(\/|$)/, ask: "Did you find the place you ski?", topics: ["Searching", "A missing venue", "A wrong place"] },
  { key: "preferences", name: "Your Preferences", match: at("/account/preferences"), ask: "Is there a setting you would like?", topics: ["Your details", "Skiing", "Suggestions"] },
  { key: "plan-account", name: "Your plan", match: at("/account/plan"), ask: "Is your plan clear?", topics: ["What is counted", "When it ends", "Paid plans"] },
  { key: "password", name: "Change password", match: at("/account/password"), ask: "How did changing your password go?", topics: [] },
  { key: "skier", name: "A skier", match: at(`/account/skiers/${ID}`), ask: "What else should a skier's page hold?", topics: ["Details", "Photo", "Contact and feedback"] },
  { key: "account", name: "Account", match: at("/(account|settings)"), ask: "What would make your account easier to manage?", topics: ["How you wax", "Skiers", "Settings"] },
];

const OTHER: FeedbackPage = { key: "other", name: "This page", match: /^/, ask: "What would make this page better?", topics: [] };

/** The form for an address, or null where none is shown: the admin's own screens. */
export function pageFor(pathname: string): FeedbackPage | null {
  if (/^\/account\/(admin|waxes)(\/|$)/.test(pathname)) return null;
  return PAGES.find((p) => p.match.test(pathname)) ?? OTHER;
}

/** A saved key's name today; a key since removed shows as it was saved. */
export const pageName = (key: string): string => (key === OTHER.key ? "Another page" : (PAGES.find((p) => p.key === key)?.name ?? key));

export type Feedback = { page: string; kind: Kind; about: string | null; message: string };

/** The form as sent, checked: what the page does not offer is refused or dropped. */
export function readFeedback(form: FormData): Feedback | { error: string } {
  const page = [...PAGES, OTHER].find((p) => p.key === form.get("page"));
  if (!page) return { error: "Could not tell which page this is about. Reload the page and try again." };
  const kind = KINDS.find((k) => k === form.get("kind"));
  if (!kind) return { error: "Choose what kind of feedback this is." };
  const message = String(form.get("message") ?? "").trim();
  if (!message) return { error: "Write a few words first." };
  if (message.length > MAX_MESSAGE) return { error: `Please keep it under ${MAX_MESSAGE} characters.` };
  return { page: page.key, kind, about: page.topics.find((t) => t === form.get("about")) ?? null, message };
}
