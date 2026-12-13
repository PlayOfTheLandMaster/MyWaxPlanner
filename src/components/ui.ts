// The app's shared looks, one name each, so a button is the same button on every screen.
// They are whole class strings (Tailwind finds classes by reading the source, so a
// class built from pieces at run time would never be generated). Add layout classes
// beside one (`${btn} w-full`), never a second colour, size or corner: two classes
// setting one property are decided by the stylesheet's order, not the list's.
// The UI Rules in CLAUDE.md say which to use where.

/** The main action of a form or card: filled with the accent. */
export const btn = "min-h-11 rounded-lg bg-accent px-4 font-semibold text-on-accent active:opacity-70 disabled:opacity-50";

/** The same, as a link. */
export const btnLink = "inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 font-semibold text-on-accent active:opacity-70";

/** A screen's one big action (Start a new wax session, I'm Done Waxing): full width, large. */
export const mainBtn =
  "flex min-h-14 w-full items-center justify-center rounded-xl bg-accent px-4 text-lg font-bold text-on-accent active:opacity-70 disabled:opacity-50";

/** A second action beside the main one: outlined, on the card colour. */
export const btnSecondary = "min-h-11 rounded-lg border border-line bg-surface px-4 text-sm font-semibold active:bg-tile disabled:opacity-50";

/** The same, as a link. */
export const btnSecondaryLink =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-semibold active:bg-tile";

/** A text box or pull-down. */
export const textBox = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";

/**
 * The bar holding a long form's Save, kept above the tab bar on a phone and at the
 * screen's foot beside the side menu (lg and up, where there is no tab bar).
 */
export const stickyBar =
  "sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-[5] -mx-4 border-t border-line bg-page px-4 py-3 lg:bottom-0";

/** A screen's one column: 16 px sides, cards 20 px apart. Charts and grids break out of it. */
export const pageMain = "mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-4 py-6";
