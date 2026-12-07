// A "forgot password" link signs the person in so they can choose a new
// password. Two kinds of link land on /auth/confirm: one carrying
// `type=recovery` (an email template that sends a token hash), and Supabase's
// default, which carries only a `code`. For that one the session itself says
// how it began: its access token's `amr` lists "recovery".

/** True when the session was started by a password-reset link. */
export function isRecoverySession(accessToken: string | undefined | null): boolean {
  if (!accessToken) return false;
  const part = accessToken.split(".")[1];
  if (!part) return false;
  try {
    const json = Buffer.from(part.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
    const amr = (JSON.parse(json) as { amr?: unknown }).amr;
    if (!Array.isArray(amr)) return false;
    return amr.some((a) => a === "recovery" || (typeof a === "object" && a !== null && (a as { method?: unknown }).method === "recovery"));
  } catch {
    return false;
  }
}

/** Where the new password is set: a fixed page, never one named by the link. */
export const NEW_PASSWORD_PATH = "/account/password";
