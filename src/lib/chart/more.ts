// A long table draws its first rows and offers the rest; components/show-more.tsx draws the buttons.

export const STEP = 50;

/** What the buttons under a table offer: the next rows, and Show all only when that would be more than the next. */
export function moreButtons(total: number, count: number): { next: number; all: boolean } {
  const left = Math.max(0, total - count);
  return { next: Math.min(STEP, left), all: left > STEP };
}
