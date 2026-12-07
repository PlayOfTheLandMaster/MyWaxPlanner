/**
 * A thumbnail's link carries the full photo's link in its fragment
 * (`#full=…`), which the browser never sends to the server, so the thumbnail
 * loads as before and ThumbImg can swap to the full photo if the resizer
 * refuses it. Carried this way, every screen that passes photo links around as
 * plain strings (the skier context, the wax box's maps) keeps working unchanged.
 */
const MARK = "#full=";

export function withFallback(thumb: string, full: string | undefined): string {
  return full ? `${thumb}${MARK}${encodeURIComponent(full)}` : thumb;
}

export function fallbackOf(src: string): string | null {
  const i = src.indexOf(MARK);
  return i < 0 ? null : decodeURIComponent(src.slice(i + MARK.length));
}
