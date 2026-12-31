// The trail of pages a person has visited in this tab, so every Cancel and
// "← back" link returns to where they actually came from. Pure functions; the
// browser side lives in components/nav-trail.tsx.
//
// Rules:
// - One entry per page (path). Changing a page's filters or search updates
//   its entry rather than adding another.
// - Arriving at a page already on the trail means going back to it: the
//   trail is cut there. Going back never builds up a loop.
// - Form pages (new, edit, add) are skipped when going back, so Cancel or
//   "back" after a save never lands on a form that was already left.

const MAX = 30;

export const pathOf = (url: string) => url.split(/[?#]/)[0] || "/";

/**
 * Pages "back" never returns to: forms (new, edit, add, copy, delete).
 */
export function isFormPage(url: string): boolean {
  return /\/(new|edit|add|copy|delete)$/.test(pathOf(url));
}

/** A session's own page, under either address. */
const isSessionPage = (path: string) => /^\/(session|history)\/[0-9a-f-]{36}$/i.test(path);
/** Plan step 2: a recommendation, used up once "Use this plan" saves it as a session. */
const isPlanStep = (path: string) => /^\/plan\/[^/]+$/.test(path);

/** What makes two addresses one page: a session has two, /history/<id> and /session/<id>. */
const pageOf = (url: string) => {
  const path = pathOf(url);
  return isSessionPage(path) ? path.replace(/^\/history\//, "/session/") : path;
};

/** The trail after arriving at url. */
export function record(trail: readonly string[], url: string): string[] {
  const page = pageOf(url);
  const at = trail.findIndex((u) => pageOf(u) === page);
  const next = at >= 0 ? [...trail.slice(0, at), url] : [...trail, url];
  return next.slice(-MAX);
}

/** Where "back" from the current page goes, or null when the trail does not say. */
export function previous(trail: readonly string[], current: string): string | null {
  const path = pathOf(current);
  const page = pageOf(current);
  const at = trail.findIndex((u) => pageOf(u) === page);
  for (let i = (at >= 0 ? at : trail.length) - 1; i >= 0; i--) {
    const u = trail[i];
    // From a session, skip the plan step it was saved from: going back there
    // would offer to save the same plan again. The Session tab is the way back.
    if (isSessionPage(path) && isPlanStep(pathOf(u))) continue;
    // A label's page (the rating preview) is opened from its wax job, so the wax job never goes back to it.
    if (isSessionPage(path) && pathOf(u).startsWith("/s/")) continue;
    // The list is above its organizations, and one just deleted is no page to go back to.
    if (path === "/account/organizations" && pathOf(u).startsWith("/account/organizations/")) continue;
    if (pageOf(u) !== page && !isFormPage(u)) return u;
  }
  return null;
}

/** A short name for a back link: "Today", "History", "Skier"… */
export function backLabel(url: string): string {
  const p = pathOf(url);
  if (p === "/") return "Today";
  if (p === "/team") return "Team";
  if (p.startsWith("/account/skiers/")) return "Skier";
  if (p.startsWith("/account/preferences")) return "Your Preferences";
  if (/^\/account\/organizations\/[^/]+$/.test(p) && p !== "/account/organizations/new") return "Organization";
  if (p.startsWith("/account/organizations")) return "Organizations";
  if (p.startsWith("/account/admin/feedback")) return "Feedback";
  if (p.startsWith("/account/admin/usage")) return "Accounts";
  if (p.startsWith("/account/admin/sources")) return "Sources";
  if (p.startsWith("/account/admin/payments")) return "Payments";
  if (p.startsWith("/account/admin")) return "Admin";
  if (p.startsWith("/account/waxes")) return "Wax details";
  if (p.startsWith("/account")) return "Account";
  if (p.startsWith("/wax-box/skis/")) return "Ski";
  if (p.startsWith("/wax-box/skis")) return "Skis";
  if (p.startsWith("/wax-box/tools")) return "Tools";
  if (/^\/wax-box\/[^/]+$/.test(p)) return "Wax";
  if (p.startsWith("/wax-box")) return "Wax box";
  if (p === "/history/compare") return "Compare";
  if (p === "/history/insights") return "Insights";
  if (/^\/(history|session)\/[^/]+\/share$/.test(p)) return "Share";
  if (/^\/session\/[^/]+\/copy$/.test(p)) return "Copy";
  if (/^\/(history|session)\/[^/]+$/.test(p)) return "Session";
  if (p.startsWith("/history")) return "History";
  if (/^\/plan\/[^/]+$/.test(p)) return "Plan";
  // The Session tab's start page lives at /plan, titled My Sessions.
  if (p.startsWith("/plan")) return "My Sessions";
  if (p === "/learn/how-to") return "How to use";
  if (/^\/learn\/notes\/[^/]+$/.test(p) && p !== "/learn/notes/new") return "Note";
  if (p.startsWith("/learn/notes")) return "Notes";
  if (/^\/learn\/[^/]+$/.test(p) && p !== "/learn/add") return "Video";
  // Learn's own tabs: back to the one that was open.
  if (p === "/learn") return /[?&]tab=videos\b/.test(url) ? "Videos" : "Notes";
  if (p.startsWith("/learn")) return "Learn";
  if (p.startsWith("/venues")) return "Venues";
  if (/^\/trips\/[^/]+$/.test(p) && p !== "/trips/new") return "Trip";
  if (p.startsWith("/trips")) return "Trips";
  return "Back";
}

/**
 * Where a form's Save returns to: the page the form sent ("back", from the
 * trail), when it is a page of this app, else the fallback. Never another
 * site: it must start with one "/" and hold no backslash or scheme.
 */
export function safeBack(raw: unknown, fallback: string): string {
  const v = typeof raw === "string" ? raw.trim() : "";
  if (!v.startsWith("/") || v.startsWith("//") || v.includes("\\") || /^\/[^/?#]*:/.test(v) || v.length > 500) return fallback;
  return isFormPage(v) ? fallback : v;
}
