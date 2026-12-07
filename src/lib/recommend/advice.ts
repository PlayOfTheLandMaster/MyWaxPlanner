// Track and sky advice on a plan (the workflow review, item 19). The owner's
// call: advice lines only, for now. They never change which wax is picked;
// once the owner has seen them on real days, they may become scoring. The
// rules are a waxer's common practice, agreed by the owner on 7 December
// 2026, not a maker's figures. Pure, so it is tested.

import type { Sky, Track } from "@/lib/history/vocab";
import type { GripType } from "./engine";

export type AdviceInput = {
  technique: "classic" | "skate";
  gripType: GripType;
  air_temp_c: number | null;
  track?: Track | null;
  sky?: Sky | null;
};

/** Sun on the snow matters for grip only near freezing, where the snow's surface warms past the air. */
export const SUN_AIR_MIN = -5;
export const SUN_AIR_MAX = 2;

export function conditionAdvice(c: AdviceInput): string[] {
  const out: string[] = [];
  const waxable = c.technique === "classic" && c.gripType === "waxable";
  if (c.track === "glazed") {
    out.push("Glazed track: consider a harder glide wax, one rated a couple of degrees colder than today. It wears better on ice.");
    if (waxable) out.push("Glazed track: klister usually grips better than hard wax on an icy track.");
  }
  if (waxable && c.sky === "sun" && c.air_temp_c !== null && c.air_temp_c >= SUN_AIR_MIN && c.air_temp_c <= SUN_AIR_MAX) {
    out.push("Sun on the snow: sunlit snow is warmer than the air, so a grip wax about 1 °C warmer may grip better.");
  }
  return out;
}
