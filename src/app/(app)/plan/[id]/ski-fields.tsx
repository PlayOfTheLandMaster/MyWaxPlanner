"use client";

import { useState } from "react";
import {
  SKI_CATEGORIES,
  SKI_CATEGORY_LABELS,
  TECHNIQUES,
  TECHNIQUE_LABELS,
  type Technique,
} from "@/lib/skis/input";
import type { PlanSki } from "@/lib/recommend/load";
import { AddSkiInline } from "@/components/add-ski-inline";
import { skisLabel } from "@/lib/skiers/possessive";
import { MODES, MODE_LABELS } from "@/lib/history/vocab";
import { mainBtn, stickyBar } from "@/components/ui";

const field =
  "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";
const label = "flex flex-col gap-1 text-sm font-medium";
const choice =
  "flex min-h-11 items-center justify-center rounded-lg border border-line bg-surface px-2 text-sm has-[:checked]:border-accent has-[:checked]:bg-tile has-[:checked]:font-semibold";

/**
 * Skis, technique and grip type, then recreational or race, the glide wax type
 * and RECOMMEND. A chosen pair answers technique and grip, so they are hidden;
 * skate skis have no grip, so the grip choice only appears for classic. Hidden
 * fields are not submitted, so nothing stale is sent.
 *
 * The page fills these, but never the pair, from the skier's last session (the owner's choice
 * 1 B, 13 December 2026); RECOMMEND stays dimmed until every choice on the
 * screen is made, a pair of skis included when the skier has any. The page
 * checks the same on the server. Recreational or Race leads, as a large
 * switch (the owner's choice 2 B), and RECOMMEND sits in the sticky bar.
 */
export function SkiFields({
  skis,
  skiers,
  me,
  initialSki,
  initialOwner,
  initialTechnique,
  initialGrip,
  initialMode,
  initialFamily,
  families,
  boxes = [],
  initialBox = "",
}: {
  skis: PlanSki[];
  skiers: { id: string; name: string }[];
  /** The account holder's name ("Finn P."). */
  me: string;
  initialSki: string;
  /** "me", a skier id, or "other" (someone with no saved skis). */
  initialOwner: string;
  initialTechnique: Technique | null;
  /** "" when not chosen yet. */
  initialGrip: string;
  initialMode: string;
  initialFamily: string;
  /** Glide wax types: [value, label]. */
  families: [string, string][];
  /** The skier's named wax boxes; none means no picker (All my waxes). */
  boxes?: { id: string; name: string }[];
  /** "" for All my waxes. */
  initialBox?: string;
}) {
  const [grip, setGrip] = useState(initialGrip);
  const [mode, setMode] = useState(initialMode);
  const [family, setFamily] = useState(initialFamily);
  // Pairs added here (Add a pair of skis…) join the list without leaving the plan.
  const [added, setAdded] = useState<PlanSki[]>([]);
  const [adding, setAdding] = useState(false);
  const allSkis = [...skis, ...added];
  const [skiId, setSkiId] = useState(initialSki);
  const [technique, setTechnique] = useState<Technique | null>(
    initialTechnique,
  );
  const ski = allSkis.find((k) => k.id === skiId);
  // Whose skis: narrows the pair list. "me" = the account holder; "other" =
  // someone with no saved skis, so there is no pair to pick.
  const [owner, setOwner] = useState(
    ski ? (ski.skier_id ?? "me") : initialOwner,
  );
  const pairs =
    owner === "other"
      ? []
      : allSkis.filter((k) =>
          owner === "me" ? k.skier_id === null : k.skier_id === owner,
        );

  // What is still to choose, in screen order; RECOMMEND waits until it is empty.
  const missing = [
    !mode && "Recreational or Race",
    !ski && pairs.length > 0 && "a pair of skis",
    !ski && pairs.length === 0 && !technique && "Classic or Skate",
    !ski && technique === "classic" && !grip && "the grip type",
    !family && "the glide wax type",
  ].filter((m): m is string => typeof m === "string");

  return (
    <>
      {/* Recreational or Race first, as one large two-way switch (the owner's choice 2 B). */}
      <fieldset>
        <legend className="sr-only">Recreational or Race</legend>
        <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-accent">
          {MODES.map((m) => (
            <label
              key={m}
              className="flex min-h-14 cursor-pointer items-center justify-center px-2 text-lg font-bold text-link active:bg-tile has-[:checked]:bg-accent has-[:checked]:text-on-accent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent"
            >
              <input type="radio" name="mode" value={m} checked={mode === m} onChange={() => setMode(m)} className="sr-only" />
              {MODE_LABELS[m]}
            </label>
          ))}
        </div>
      </fieldset>
      {skiers.length > 0 && (
        <label className={label}>
          Whose skis
          <select
            name="owner"
            value={owner}
            onChange={(e) => {
              setOwner(e.target.value);
              setSkiId("");
            }}
            className={field}
          >
            <option value="me">{me}</option>
            {skiers.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
            <option value="other">Other</option>
          </select>
        </label>
      )}
      {pairs.length > 0 && (
        <label className={label}>
          {skisLabel(owner === "me" ? me : skiers.find((k) => k.id === owner)?.name)}
          <select
            name="ski"
            value={skiId}
            onChange={(e) => setSkiId(e.target.value)}
            className={field}
          >
            <option value="">Select ski</option>
            {pairs.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name} — {TECHNIQUE_LABELS[k.technique]}
                {k.category
                  ? `, ${SKI_CATEGORY_LABELS[k.category].split(" ")[0].toLowerCase()}`
                  : ""}
              </option>
            ))}
          </select>
        </label>
      )}
      {/* A link under the list, not a choice in it: an Add… choice in a pull-down opened nothing on iPad. */}
      {owner !== "other" && !adding && (
        <button type="button" onClick={() => setAdding(true)} className="-mt-1 inline-flex min-h-11 items-center self-start text-sm text-link underline">
          + Add a pair of skis to the list
        </button>
      )}
      {adding && (
        <AddSkiInline
          owner={owner === "me" ? null : owner}
          technique={technique}
          onAdded={(k) => {
            setAdded((ks) => [...ks, { id: k.id, skier_id: k.skier_id, name: k.name, technique: k.technique, category: k.category as PlanSki["category"], grind: k.grind, grip_zone_cm: k.grip_zone_cm }]);
            setSkiId(k.id);
            setAdding(false);
          }}
          onCancel={() => setAdding(false)}
        />
      )}

      {ski ? (
        <p className="-mt-2 text-sm text-muted">
          {TECHNIQUE_LABELS[ski.technique]}
          {ski.technique === "classic" && ski.category
            ? ` · ${SKI_CATEGORY_LABELS[ski.category]}`
            : ""}
          {ski.grind ? ` · ${ski.grind} grind` : ""}
        </p>
      ) : pairs.length > 0 ? null : (
        // Only with no pair to pick: a pair answers both.
        <>
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 text-sm font-medium">Technique</legend>
            <div className="grid grid-cols-2 gap-2">
              {TECHNIQUES.map((t) => (
                <label key={t} className={choice}>
                  <input
                    type="radio"
                    name="technique"
                    value={t}
                    checked={technique === t}
                    onChange={() => setTechnique(t)}
                    className="sr-only"
                  />
                  {TECHNIQUE_LABELS[t]}
                </label>
              ))}
            </div>
          </fieldset>
          {technique === "classic" && (
            <label className={label}>
              Grip type
              <select name="grip" value={grip} onChange={(e) => setGrip(e.target.value)} className={field}>
                <option value="">Choose…</option>
                {SKI_CATEGORIES.map((g) => (
                  <option key={g} value={g}>
                    {SKI_CATEGORY_LABELS[g]}
                  </option>
                ))}
              </select>
            </label>
          )}
        </>
      )}
      <label className={label}>
        Glide wax type
        <select name="family" value={family} onChange={(e) => setFamily(e.target.value)} className={field}>
          <option value="">Choose…</option>
          {families.map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
      </label>
      {/* Named wax boxes (the enhancement batch, item 4): optional, All my waxes unless one is picked. */}
      {boxes.length > 0 && (
        <label className={label}>
          Wax box
          <select name="box" defaultValue={initialBox} className={field}>
            <option value="">All my waxes</option>
            {boxes.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {/* Sticky above the tab bar, so it is in reach however long the form (the UX plan, 3.1). */}
      <div className={`${stickyBar} -mb-4 flex flex-col gap-1 rounded-b-xl`}>
        <button type="submit" disabled={missing.length > 0} className={`${mainBtn} tracking-wide`}>
          RECOMMEND
        </button>
        {missing.length > 0 && <p className="text-center text-sm text-muted">Choose {listed(missing)} first.</p>}
      </div>
    </>
  );
}

/** "a, b and c". */
function listed(items: string[]): string {
  return items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
