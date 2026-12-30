"use client";

import { startTransition, useActionState, useState } from "react";
import type { SkiFormState } from "./actions";
import { BackField } from "@/components/nav-trail";
import {
  SKI_BRANDS,
  SKI_CATEGORIES,
  SKI_CATEGORY_LABELS,
  TECHNIQUES,
  TECHNIQUE_LABELS,
  type SkiInput,
  type Technique,
} from "@/lib/skis/input";
import { btn } from "@/components/ui";

const field = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";
const label = "flex flex-col gap-1 text-sm font-medium";
const OTHER = "__other";

export function SkiForm({
  save,
  initial,
  submitLabel,
  skiers,
  me,
  defaultSkier,
  ownerId,
}: {
  save: (prev: SkiFormState, data: FormData) => Promise<SkiFormState>;
  initial?: SkiInput;
  submitLabel: string;
  /** The account's skiers; the owner pull-down only shows when there are any. */
  skiers: { id: string; name: string }[];
  /** The account holder's name ("Finn P."), for their own choice. */
  me: string;
  defaultSkier?: string;
  /** Whose pair this is, already settled: the pull-down is left out. */
  ownerId?: string;
}) {
  const [state, action, pending] = useActionState<SkiFormState, FormData>(save, {});
  const [technique, setTechnique] = useState<Technique | "">(initial?.technique ?? "");
  const [category, setCategory] = useState(initial?.category ?? "");
  // A saved brand that is not in the list (typed under "Other" before) opens
  // on "Other…" with its name in the box, so editing a ski never loses it.
  const initialIsListed = (SKI_BRANDS as readonly string[]).includes(initial?.brand ?? "");
  const [brandChoice, setBrandChoice] = useState<string>(
    !initial?.brand ? "" : initialIsListed ? initial.brand : OTHER,
  );

  return (
    <form
      // The server says what is missing; the browser's check stays off because
      // a missing Classic/Skate (hidden radios) blocked Save silently on iPad.
      noValidate
      // Submitted by hand so a refused save keeps what was typed (React
      // empties a form after an action={…} submission).
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="flex flex-col gap-5"
    >
      {/* Save returns to the list or chart as it was left, skier filter included. */}
      <BackField fallback="/wax-box/skis" />
      {ownerId && <input type="hidden" name="skier_id" value={ownerId} />}
      {!ownerId && skiers.length > 0 && (
        <label className={label}>
          Owner
          <select name="skier_id" defaultValue={initial ? (initial.skier_id ?? "") : (defaultSkier ?? "")} className={field}>
            <option value="">{me}</option>
            {skiers.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </select>
        </label>
      )}

      <label className={label}>
        Name
        <input
          name="name"
          required
          defaultValue={initial?.name}
          placeholder="e.g. Race classic, Rock skis"
          className={field}
        />
      </label>

      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-sm font-medium">Technique</legend>
        <div className="grid grid-cols-2 gap-2">
          {TECHNIQUES.map((t) => (
            <label
              key={t}
              className="flex min-h-11 items-center justify-center rounded-lg border border-line bg-surface has-[:checked]:border-accent has-[:checked]:bg-tile has-[:checked]:font-semibold"
            >
              <input
                type="radio"
                name="technique"
                value={t}
                required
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
          <select
            name="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={field}
          >
            <option value="">Choose…</option>
            {SKI_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {SKI_CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </label>
      )}

      {technique === "classic" && category === "waxable" && (
        <label className={label}>
          Grip zone length, cm
          <input
            name="grip_zone_cm"
            inputMode="decimal"
            defaultValue={initial?.grip_zone_cm ?? ""}
            placeholder="e.g. 60"
            className={field}
          />
        </label>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <label className={label}>
            Maker
            <select
              value={brandChoice}
              onChange={(e) => setBrandChoice(e.target.value)}
              className={field}
            >
              <option value="">Choose…</option>
              {SKI_BRANDS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
              <option value={OTHER}>Other…</option>
            </select>
          </label>
          {brandChoice === OTHER ? (
            <input
              name="brand"
              aria-label="Maker's name"
              defaultValue={initialIsListed ? "" : (initial?.brand ?? "")}
              placeholder="Type the maker"
              className={field}
            />
          ) : (
            <input type="hidden" name="brand" value={brandChoice} />
          )}
        </div>
        <label className={label}>
          Model
          <input name="model" defaultValue={initial?.model ?? ""} className={field} />
        </label>
      </div>

      {/* The owner's request. Never negative, so the number keypad is fine here. */}
      <label className={label}>
        Length, cm
        <input name="length_cm" inputMode="numeric" defaultValue={initial?.length_cm ?? ""} className={field} />
        <span className="text-xs font-normal text-muted">As printed on the ski, for example 192.</span>
      </label>

      <label className={label}>
        Base material
        <input
          name="base_material"
          defaultValue={initial?.base_material ?? ""}
          placeholder="e.g. Sintered race base"
          className={field}
        />
      </label>

      <label className={label}>
        Grind / structure
        <input
          name="grind"
          defaultValue={initial?.grind ?? ""}
          placeholder="e.g. Fine, Universal, or the grind's name"
          className={field}
        />
      </label>

      <label className={label}>
        Flex
        <input name="flex" defaultValue={initial?.flex ?? ""} placeholder="e.g. Medium, or a number" className={field} />
      </label>

      <label className={label}>
        Notes
        <textarea
          name="notes"
          rows={3}
          defaultValue={initial?.notes ?? ""}
          className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-base"
        />
      </label>

      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className={btn}
      >
        {pending ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}
