"use client";

import { useSay } from "@/components/shop/say";
import { startTransition, useActionState } from "react";
import type { LabelFormState } from "@/app/(app)/session/label-actions";
import { btn, textBox } from "@/components/ui";

/** The initials and whether the wax is private, for a new label and for changing one. The shop is asked only for a new one. */
export function LabelForm({
  save,
  shops,
  initial,
  submitLabel,
}: {
  save: (prev: LabelFormState, form: FormData) => Promise<LabelFormState>;
  /** Only when making a label: its shop never changes (the owner's rule, 31 December 2026). */
  shops?: { id: string; name: string }[];
  initial: { organization_id: string; initials: string; wax_private: boolean };
  submitLabel: string;
}) {
  const [state, action, pending] = useActionState<LabelFormState, FormData>(save, {});
  const say = useSay();
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="flex flex-col gap-3"
    >
      {shops && (
        <label className="flex flex-col gap-1 text-sm font-medium">
          Shop
          <select name="organization_id" defaultValue={initial.organization_id} className={textBox}>
            {shops.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="flex flex-col gap-1 text-sm font-medium">
        {say("Skier's initials")}
        <input name="initials" maxLength={12} defaultValue={initial.initials} autoComplete="off" autoCapitalize="characters" className={textBox} />
        <span className="font-normal text-muted">Only initials are shown, never a name.</span>
      </label>
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" name="wax_private" defaultChecked={initial.wax_private} className="size-6 accent-accent" />
        <span>
          Keep the wax private
          <span className="block text-sm text-muted">Anyone who scans it sees “Wax: Private”.</span>
        </span>
      </label>
      <button type="submit" disabled={pending} className={btn}>
        {pending ? "Saving…" : submitLabel}
      </button>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      {state.saved && !pending && (
        <p role="status" className="text-sm text-link">
          Saved.
        </p>
      )}
    </form>
  );
}
