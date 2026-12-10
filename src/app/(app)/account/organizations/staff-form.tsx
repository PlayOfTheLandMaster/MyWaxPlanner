"use client";

import { useActionState, useRef } from "react";
import { STAFF_ROLES, STAFF_ROLE_LABELS } from "@/lib/organizations/vocab";
import type { StaffFormState } from "./actions";

const field = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";
const label = "flex flex-col gap-1 text-sm font-medium";

/** Adding (empties itself after each, for several in a row) or editing one staff member. */
export function StaffForm({
  save,
  initial,
  submitLabel,
}: {
  save: (prev: StaffFormState, form: FormData) => Promise<StaffFormState>;
  initial?: { name: string; role: string; email: string | null; phone: string | null };
  submitLabel: string;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<StaffFormState, FormData>(async (prev, form) => {
    const r = await save(prev, form);
    if (r.added && ref.current) {
      ref.current.reset();
      ref.current.querySelector<HTMLInputElement>("input[name=name]")?.focus();
    }
    return r;
  }, {});
  return (
    <form ref={ref} action={action} noValidate className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        <label className={label}>
          Name
          <input name="name" maxLength={80} defaultValue={initial?.name ?? ""} autoComplete="off" className={field} />
        </label>
        <label className={label}>
          Role
          <select name="role" defaultValue={initial?.role ?? "wax_tech"} className={field}>
            {STAFF_ROLES.map((r) => (
              <option key={r} value={r}>
                {STAFF_ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className={label}>
        Email (optional)
        <input name="email" type="email" autoCapitalize="none" maxLength={254} defaultValue={initial?.email ?? ""} className={field} />
      </label>
      <label className={label}>
        Phone (optional)
        <input name="phone" type="tel" maxLength={40} defaultValue={initial?.phone ?? ""} className={field} />
      </label>
      <button type="submit" disabled={pending} className="min-h-11 rounded-lg bg-accent px-4 font-semibold text-on-accent active:opacity-70 disabled:opacity-50">
        {pending ? "Saving…" : submitLabel}
      </button>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          Not saved yet. {state.error}
        </p>
      )}
      {state.added && (
        <p role="status" className="text-sm text-link">
          Added {state.added}. Add the next, or close this.
        </p>
      )}
      {state.saved && (
        <p role="status" className="text-sm text-link">
          Saved.
        </p>
      )}
    </form>
  );
}
