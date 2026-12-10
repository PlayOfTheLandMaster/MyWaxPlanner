"use client";

import { startTransition, useActionState } from "react";
import type { TripFormState } from "./actions";
import { TRIP_KINDS, TRIP_KIND_LABELS } from "@/lib/trips/input";

const field = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";
const label = "flex flex-col gap-1 text-sm font-medium";

export type TripInitial = {
  name: string;
  kind: string;
  starts_on: string;
  ends_on: string | null;
  venue_id: string | null;
  organization_id: string | null;
  notes: string | null;
};

/** A trip or race, new or edited. */
export function TripForm({
  save,
  initial,
  submitLabel,
  venues,
  organizations,
  today,
}: {
  save: (prev: TripFormState, data: FormData) => Promise<TripFormState>;
  initial?: TripInitial;
  submitLabel: string;
  venues: { id: string; name: string }[];
  organizations: { id: string; name: string }[];
  today: string;
}) {
  const [state, action, pending] = useActionState<TripFormState, FormData>(save, {});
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
      <fieldset>
        <legend className="mb-2 text-sm font-medium">A trip or a race?</legend>
        <div className="grid grid-cols-2 gap-2">
          {TRIP_KINDS.map((k) => (
            <label
              key={k}
              className="flex min-h-11 items-center justify-center rounded-lg border border-line px-4 font-semibold has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-on-accent"
            >
              <input type="radio" name="kind" value={k} defaultChecked={(initial?.kind ?? "trip") === k} className="sr-only" />
              {TRIP_KIND_LABELS[k]}
            </label>
          ))}
        </div>
      </fieldset>
      <label className={label}>
        Name
        <input name="name" maxLength={80} defaultValue={initial?.name ?? ""} className={field} autoComplete="off" />
        <span className="font-normal text-muted">For example Provincials 2027 or Silver Star camp.</span>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className={label}>
          First day
          <input name="starts_on" type="date" defaultValue={initial?.starts_on ?? today} className={field} />
        </label>
        <label className={label}>
          Last day
          <input name="ends_on" type="date" defaultValue={initial?.ends_on ?? ""} className={field} />
        </label>
        <p className="col-span-2 text-sm text-muted">Leave the last day empty for a one-day race.</p>
      </div>
      <label className={label}>
        Venue <span className="font-normal text-muted">(optional)</span>
        <select name="venue_id" defaultValue={initial?.venue_id ?? ""} className={field}>
          <option value="">Not set</option>
          {venues.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
      </label>
      {organizations.length > 0 && (
        <label className={label}>
          Organization <span className="font-normal text-muted">(optional)</span>
          <select name="organization_id" defaultValue={initial?.organization_id ?? ""} className={field}>
            <option value="">None</option>
            {organizations.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
          <span className="font-normal text-muted">Whose trip it is. Skiers are added on the next screen.</span>
        </label>
      )}
      <label className={label}>
        Notes <span className="font-normal text-muted">(optional)</span>
        <textarea name="notes" maxLength={1000} rows={3} defaultValue={initial?.notes ?? ""} className={`${field} py-2`} />
      </label>
      <button type="submit" disabled={pending} className="min-h-11 rounded-lg bg-accent px-4 font-semibold text-on-accent active:opacity-70 disabled:opacity-50">
        {pending ? "Saving…" : submitLabel}
      </button>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          Not saved yet. {state.error}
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
