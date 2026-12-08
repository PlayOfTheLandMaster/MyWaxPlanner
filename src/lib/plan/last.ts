// "Same as last time" on the planner's skis screen (the workflow review,
// item 21): one tap that fills the last session's choices for the skier the
// plan is for. A deliberate choice, never a pre-fill (the owner's call that
// nothing on that screen is pre-filled still stands). Pure, so it is tested.

import { MODE_LABELS } from "@/lib/history/vocab";
import { TECHNIQUE_LABELS } from "@/lib/skis/input";

/** The latest session for this skier, with the glide wax type its plan was made with (null before it was kept). */
export type LastSession = {
  ski_id: string | null;
  technique: "classic" | "skate";
  mode: "recreational" | "race";
  family: string | null;
  /** The named wax box the plan was made from (enhancement batch, item 4); null for All my waxes. */
  box_id?: string | null;
};

export type LastChoice = {
  /** The address parameters the skis screen reads: owner, then ski or technique, mode, family. */
  params: [string, string][];
  /** What it fills, in one line: "Speedmax · Recreational · glide wax: any". */
  label: string;
};

export function lastChoice(
  last: LastSession | null,
  owner: string,
  skis: { id: string; name: string; skier_id: string | null }[],
  families: [string, string][],
  boxes: { id: string; name: string }[] = [],
): LastChoice | null {
  if (!last || owner === "other") return null;
  const ski = skis.find((k) => k.id === last.ski_id && (k.skier_id ?? "me") === owner) ?? null;
  const family = families.find(([k]) => k === last.family) ?? null;
  const params: [string, string][] = [["owner", owner]];
  // A pair answers technique and grip type; a deleted pair leaves the technique,
  // and a classic session's grip type is then chosen on the screen.
  if (ski) params.push(["ski", ski.id]);
  else params.push(["technique", last.technique]);
  params.push(["mode", last.mode]);
  if (family) params.push(["family", family[0]]);
  // A box deleted since is left out: the plan then uses All my waxes.
  const box = boxes.find((b) => b.id === last.box_id) ?? null;
  if (box) params.push(["box", box.id]);
  const label = [
    ski ? ski.name : TECHNIQUE_LABELS[last.technique],
    MODE_LABELS[last.mode],
    family ? `glide wax: ${family[1].toLowerCase()}` : null,
    box ? box.name : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return { params, label };
}
