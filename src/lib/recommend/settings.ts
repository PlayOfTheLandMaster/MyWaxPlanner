// The suggestion settings on Account → Your Preferences (the enhancement batch,
// item 5), saved on profiles. The planner applies them in load.ts and engine.ts.
/** Account → Your Preferences' three suggestion settings (the enhancement batch, item 5), with their defaults. */
export type SuggestionSettings = { hideDiscontinued: boolean; fluoroFreeOnly: boolean; otherBrands: boolean };

export function readSettings(row: Record<string, unknown> | null | undefined): SuggestionSettings {
  return {
    hideDiscontinued: row?.hide_discontinued === true,
    fluoroFreeOnly: row?.fluoro_free_only === true,
    otherBrands: row?.other_brands !== false,
  };
}

/** The settings that change a plan, in words, for the line under the plan; empty when all are at their defaults. */
export function settingsText(s: SuggestionSettings): string[] {
  const out: string[] = [];
  if (s.fluoroFreeOnly) out.push("fluoro-free only");
  if (s.hideDiscontinued) out.push("discontinued waxes left out");
  if (!s.otherBrands) out.push("only brands you own");
  return out;
}
