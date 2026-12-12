// A session's Strava activity: a link, nothing more (the owner's choice, 12
// December 2026). The app never signs in to Strava or reads the activity:
// Strava's own API needs a paid subscription to register an app and allows
// few athletes, and km and hours lasted are already asked on Edit this
// record. Pure, so it can be tested; saved by rateSession and setStravaLink.

/**
 * The only hosts a link may point at. strava.app.link is what the Strava
 * app's Share → Copy link gives; strava.com is the web address. Anything else
 * is refused, so the button never opens a page Strava did not serve.
 */
export const STRAVA_HOSTS = ["www.strava.com", "strava.com", "strava.app.link"] as const;

/** Longer than any real Strava link, short enough that the column is never a dumping ground. */
export const STRAVA_MAX = 500;

export type StravaRead = { link: string | null; error?: undefined } | { link?: undefined; error: string };

/**
 * Reads what was pasted into the Strava box. Empty is no link (so clearing
 * the box removes one). The app's share sheet can paste a sentence around the
 * address ("Check out my activity on Strava: https://…"), so the first
 * address in the text is the one kept. http is turned into https.
 */
export function readStravaLink(raw: FormDataEntryValue | null | undefined): StravaRead {
  const text = typeof raw === "string" ? raw.trim() : "";
  if (text === "") return { link: null };

  const found = text.match(/https?:\/\/\S+/i)?.[0] ?? (/^(www\.)?strava\.(com|app\.link)\//i.test(text) ? `https://${text.split(/\s/)[0]}` : null);
  if (!found) return { error: "Paste the activity's link from Strava (it starts with https://)." };

  let url: URL;
  try {
    url = new URL(found);
  } catch {
    return { error: "That Strava link could not be read. Copy it again from Strava." };
  }
  if (!(STRAVA_HOSTS as readonly string[]).includes(url.hostname.toLowerCase())) {
    return { error: "That is not a Strava link. In Strava, open the activity, tap Share, then Copy link." };
  }
  if (url.username || url.password || (url.port && url.port !== "443")) {
    return { error: "That is not a Strava link. In Strava, open the activity, tap Share, then Copy link." };
  }
  if (url.pathname === "/" || url.pathname === "") {
    return { error: "That link is Strava's home page, not an activity. Open the activity, tap Share, then Copy link." };
  }

  url.protocol = "https:";
  url.hostname = url.hostname.toLowerCase();
  url.port = "";
  const link = url.toString();
  if (link.length > STRAVA_MAX) return { error: "That Strava link is too long to save." };
  return { link };
}
