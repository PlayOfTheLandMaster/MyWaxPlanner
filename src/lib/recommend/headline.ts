// The plan's answer at a glance (the UX plan, 3.1, layout 1): one wax for
// glide and, on classic, one for grip, shown large above the full plan. It
// only chooses which of the plan's own picks to lead with; it never changes
// a pick.

import type { LayerPlan, Pick } from "./engine";

export type Headline = { zone: "glide" | "grip"; layer: LayerPlan; pick: Pick };

// The layer that answers "which wax today?" in each zone: the one chosen by
// temperature (TEMP_CRITICAL), kick before a klister cover.
const LEAD: Record<"glide" | "grip", string[]> = { glide: ["temperature"], grip: ["kick", "cover"] };

/** Glide first, then grip; a zone with no wax picked from the box is left out. */
export function headlines(layers: LayerPlan[]): Headline[] {
  const out: Headline[] = [];
  for (const zone of ["glide", "grip"] as const) {
    const inZone = layers.filter((l) => l.zone === zone && l.pick);
    const lead = LEAD[zone].map((role) => inZone.find((l) => l.role === role)).find(Boolean) ?? inZone[0];
    if (lead?.pick) out.push({ zone, layer: lead, pick: lead.pick });
  }
  return out;
}
