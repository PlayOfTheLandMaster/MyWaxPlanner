/**
 * The shortest password the app accepts, at sign-up and when one is changed.
 * It matches the live Supabase setting (Authentication → Email, 10 since
 * 10 December 2026), so the app says it before Supabase refuses it.
 */
export const MIN_PASSWORD = 10;

/** A new password typed twice: the password, or what is wrong with it. */
export function readNewPassword(password: string, repeat: string): { password: string } | { error: string } {
  if (!password) return { error: "Type a new password." };
  if (password.length < MIN_PASSWORD) return { error: `Use a password of at least ${MIN_PASSWORD} characters.` };
  if (password !== repeat) return { error: "The two passwords are not the same. Type them again." };
  return { password };
}

/**
 * Supabase's refusal of a password, in plain words. With "Prevent use of leaked
 * passwords" on it refuses one found in public leaks (code weak_password); its
 * own message reads like a fault of the app. Anything else is passed through.
 */
export function passwordRefusal(error: { code?: string; message: string }): string {
  if (error.code === "weak_password" || /weak|leak|pwned/i.test(error.message)) {
    return "That password has appeared in a public data leak, so it can't be used. Choose a different one.";
  }
  return error.message;
}
