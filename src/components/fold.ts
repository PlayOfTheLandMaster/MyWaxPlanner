// The folding cards on Today and Plan a wax session share one frame and one header, so
// their arrows line up and their rows are the same height.
export const fold = "rounded-xl border border-line bg-surface";
export const foldHead = "flex min-h-16 cursor-pointer items-center gap-3 px-4 py-2 active:bg-tile";
// Rows that belong together (Today's location, weather and Skiing Conditions)
// share one panel with lines between them, rather than a card each (the
// owner's redesign, step 3). Its rows are folds with no frame of their own.
// A larger corner than a card or a button: the panel is the biggest thing.
export const panel = "overflow-hidden rounded-2xl border border-line bg-surface divide-y divide-line";
