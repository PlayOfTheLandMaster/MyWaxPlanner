// Skier feedback by link (Part 3 of the owner's spec). A link is a
// feedback_requests row: an unguessable token for one wax job of one skier,
// open 14 days, used once. Phase 1 hands it over by the phone's share sheet,
// Copy link or a QR code; email (Resend) is to come, and would take the same
// FeedbackLink and send it to `email`, so nothing here assumes how a link
// travels.

/** A token as the database makes it: 24 URL-safe characters (144 random bits). */
export function isToken(s: string): boolean {
  return /^[A-Za-z0-9_-]{24,64}$/.test(s);
}

/** The page a skier opens. */
export function feedbackUrl(origin: string, token: string): string {
  return `${origin.replace(/\/$/, "")}/feedback/${token}`;
}

/** The address the app is being used at, from the request's headers (preview or live). */
export function originFrom(headers: { get(name: string): string | null }): string {
  const host = headers.get("x-forwarded-host") ?? headers.get("host") ?? "www.mywaxplanner.com";
  const proto = headers.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto.split(",")[0].trim()}://${host.split(",")[0].trim()}`;
}

export type LinkState = "open" | "used" | "expired";

export function linkState(r: { used_at: string | null; expires_at: string }, now: Date): LinkState {
  if (r.used_at) return "used";
  return new Date(r.expires_at).getTime() <= now.getTime() ? "expired" : "open";
}

/** One link as a screen or, later, an email shows it. */
export type FeedbackLink = {
  skierId: string;
  skierName: string;
  url: string;
  expiresAt: string;
  /** The skier's contact email, for sending the link once email is added. */
  email: string | null;
};

/** What a skier sent, read from the public page's form, or why it cannot be sent. */
export function readFeedback(
  form: FormData,
  hasGrip: boolean,
): { glide: number; grip: number | null; comment: string | null } | { error: string } {
  const rating = (name: string) => {
    const n = Number(form.get(name));
    return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
  };
  const glide = rating("glide");
  if (glide === null) return { error: "Choose a number for Glide." };
  const grip = hasGrip ? rating("grip") : null;
  if (hasGrip && grip === null) return { error: "Choose a number for Grip." };
  const raw = String(form.get("comment") ?? "").trim();
  if (raw.length > 500) return { error: "Keep the comment under 500 characters." };
  return { glide, grip, comment: raw || null };
}
