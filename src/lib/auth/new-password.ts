/** The shortest password the app accepts, at sign-up and when one is changed. */
export const MIN_PASSWORD = 8;

/** A new password typed twice: the password, or what is wrong with it. */
export function readNewPassword(password: string, repeat: string): { password: string } | { error: string } {
  if (!password) return { error: "Type a new password." };
  if (password.length < MIN_PASSWORD) return { error: `Use a password of at least ${MIN_PASSWORD} characters.` };
  if (password !== repeat) return { error: "The two passwords are not the same. Type them again." };
  return { password };
}
