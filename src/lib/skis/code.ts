// A pair's Ski ID, made by the database (20261310000000): six letters and digits,
// without those that look alike, shown in two halves. Pure, so it is tested.

/** "K7M4QX" as people read it: "K7M-4QX". */
export const showSkiCode = (code: string) => `${code.slice(0, 3)}-${code.slice(3)}`;

/** What was typed or scanned, as the database keeps it, or null when it cannot be a Ski ID. */
export function readSkiCode(typed: string): string | null {
  const t = typed.trim().toUpperCase().replace(/^([^\s-]{3})[\s-]([^\s-]{3})$/, "$1$2");
  return /^[2-9A-HJKMNP-TV-Z]{6}$/.test(t) ? t : null;
}
