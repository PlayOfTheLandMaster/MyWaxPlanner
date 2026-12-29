"use client";

import { startTransition, useActionState } from "react";
import type { OrgFormState } from "./actions";
import { ORG_KINDS, ORG_KIND_LABELS } from "@/lib/organizations/vocab";
import type { Organization } from "@/lib/organizations/load";
import { useIsShop } from "@/components/shop/say";
import { btn } from "@/components/ui";

const field = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";
const label = "flex flex-col gap-1 text-sm font-medium";

/** An organization's details, new or edited. */
export function OrgForm({
  save,
  initial,
  submitLabel,
}: {
  save: (prev: OrgFormState, data: FormData) => Promise<OrgFormState>;
  initial?: Organization;
  submitLabel: string;
}) {
  const shop = useIsShop();
  const [state, action, pending] = useActionState<OrgFormState, FormData>(save, {});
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
      <label className={label}>
        Name
        <input name="name" maxLength={80} defaultValue={initial?.name ?? ""} className={field} autoComplete="off" />
        <span className="font-normal text-muted">{shop ? "As your customers know it." : "For example Rossland Nordic or U16 Provincial Team."}</span>
      </label>
      {shop ? (
        <input type="hidden" name="kind" value="shop" />
      ) : (
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Type</legend>
          <div className="flex flex-wrap gap-2">
            {ORG_KINDS.map((k) => (
              <label
                key={k}
                className="flex min-h-11 items-center rounded-lg border border-line px-4 text-sm font-semibold has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-on-accent"
              >
                <input type="radio" name="kind" value={k} defaultChecked={(initial?.kind ?? "club") === k} className="sr-only" />
                {ORG_KIND_LABELS[k]}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <label className={label}>
        City <span className="font-normal text-muted">(optional)</span>
        <input name="city" maxLength={80} defaultValue={initial?.city ?? ""} className={field} />
      </label>
      <label className={label}>
        Website <span className="font-normal text-muted">(optional)</span>
        <input name="website" type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" maxLength={200} defaultValue={initial?.website?.replace(/^https:\/\//, "") ?? ""} className={field} autoComplete="off" />
      </label>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-semibold">Contact (optional)</legend>
        <label className={label}>
          Name
          <input name="contact_name" maxLength={80} defaultValue={initial?.contact_name ?? ""} className={field} autoComplete="off" />
        </label>
        <label className={label}>
          Email
          <input name="contact_email" type="email" maxLength={254} defaultValue={initial?.contact_email ?? ""} className={field} autoComplete="off" />
        </label>
        <label className={label}>
          Phone
          <input name="contact_phone" type="tel" maxLength={40} defaultValue={initial?.contact_phone ?? ""} className={field} autoComplete="off" />
        </label>
      </fieldset>
      <label className={label}>
        Notes <span className="font-normal text-muted">(optional)</span>
        <textarea name="notes" maxLength={1000} rows={3} defaultValue={initial?.notes ?? ""} className={`${field} py-2`} />
      </label>
      <button type="submit" disabled={pending} className={btn}>
        {pending ? "Saving…" : submitLabel}
      </button>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          Not saved yet. {shop ? state.error.replace("organization", "shop") : state.error}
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
