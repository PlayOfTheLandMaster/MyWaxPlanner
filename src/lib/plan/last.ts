// What the planner's skis screen fills in from the skier's last session: mode,
// glide wax type and wax box. Never the pair of skis: the skier picks it each
// time (the owner's call, 22 December 2026), as a pair filled in by itself is
// easily waxed for by mistake. Pure, so it is tested.

import { MODE_LABELS } from "@/lib/history/vocab";
import { TECHNIQUE_LABELS } from "@/lib/skis/input";

/** The latest session for this skier, with the glide wax type its plan was made with (null before it was kept). */
export type LastSession = {
  technique: "classic" | "skate";
  mode: "recreational" | "race";
  family: string | null;
  /** The named wax box the plan was made from (enhancement batch, item 4); null for All my waxes. */
  box_id?: string | null;
};

export type LastChoice = {
  /** The address parameters the skis screen reads: owner, technique (only for a skier with no pairs), mode, family, box. */
  params: [string, string][];
  /** What it fills, in one line: "Recreational · glide wax: any". */
  label: string;
};

export function lastChoice(
  last: LastSession | null,
  owner: string,
  skis: { skier_id: string | null }[],
  families: [string, string][],
  boxes: { id: string; name: string }[] = [],
): LastChoice | null {
  if (!last || owner === "other") return null;
  const hasPairs = skis.some((k) => (k.skier_id ?? "me") === owner);
  const family = families.find(([k]) => k === last.family) ?? null;
  const params: [string, string][] = [["owner", owner]];
  // The pair, once picked, answers technique and grip type. With no pair to
  // pick, the technique is filled and a classic grip type chosen on the screen.
  if (!hasPairs) params.push(["technique", last.technique]);
  params.push(["mode", last.mode]);
  if (family) params.push(["family", family[0]]);
  // A box deleted since is left out: the plan then uses All my waxes.
  const box = boxes.find((b) => b.id === last.box_id) ?? null;
  if (box) params.push(["box", box.id]);
  const label = [
    hasPairs ? null : TECHNIQUE_LABELS[last.technique],
    MODE_LABELS[last.mode],
    family ? `glide wax: ${family[1].toLowerCase()}` : null,
    box ? box.name : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return { params, label };
}
