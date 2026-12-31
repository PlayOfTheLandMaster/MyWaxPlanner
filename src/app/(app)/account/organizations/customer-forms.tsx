"use client";

import { startTransition, useActionState, useRef, type FormEvent } from "react";
import type { CustomerFormState } from "./customer-actions";
import { btn, textBox } from "@/components/ui";
import { BackField } from "@/components/nav-trail";

type Save = (prev: CustomerFormState, form: FormData) => Promise<CustomerFormState>;

const label = "flex flex-col gap-1 text-sm font-medium";
// As printed on the shop's own paperwork: no capitals or corrections of the phone's.
const id = { name: "customer_id", maxLength: 60, autoComplete: "off", autoCapitalize: "none", autoCorrect: "off", spellCheck: false, className: textBox };

// Not a form action: React would empty the boxes when the save is refused.
const submitTo = (action: (form: FormData) => void) => (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const form = new FormData(e.currentTarget);
  startTransition(() => action(form));
};

function Said({ state, pending }: { state: CustomerFormState; pending: boolean }) {
  if (pending) return null;
  if (state.error) {
    return (
      <p role="alert" className="text-sm text-danger">
        {state.error}
      </p>
    );
  }
  return state.done ? (
    <p role="status" className="text-sm text-link">
      {state.done}
    </p>
  ) : null;
}

/** Add a customer: empties itself after each, for several in a row, and keeps what was typed when refused. */
export function AddCustomerForm({ save, customerId, submitLabel = "Add customer" }: { save: Save; /** Already typed or scanned. */ customerId?: string; submitLabel?: string }) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<CustomerFormState, FormData>(async (prev, form) => {
    const r = await save(prev, form);
    if (r.done && ref.current) {
      ref.current.reset();
      ref.current.querySelector<HTMLInputElement>("input[name=first_name]")?.focus();
    }
    return r;
  }, {});
  return (
    <form ref={ref} onSubmit={submitTo(action)} noValidate className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        <label className={label}>
          First name
          <input name="first_name" maxLength={40} autoComplete="off" autoCapitalize="words" className={textBox} />
        </label>
        <label className={label}>
          Last name
          <input name="last_name" maxLength={60} autoComplete="off" autoCapitalize="words" className={textBox} />
        </label>
      </div>
      <label className={label}>
        Customer ID
        <input {...id} defaultValue={customerId} />
        <span className="font-normal text-muted">Your own number for them, typed or scanned. Optional.</span>
      </label>
      <button type="submit" disabled={pending} className={btn}>
        {pending ? "Adding…" : submitLabel}
      </button>
      <Said state={state} pending={pending} />
    </form>
  );
}

/** A customer's page: everything a shop keeps about them, with one Save. */
export function CustomerForm({
  save,
  backTo,
  initial,
}: {
  save: Save;
  backTo: string;
  initial: { first_name: string; last_name: string; customer_id: string | null; contact_email: string | null; contact_phone: string | null; notes: string | null };
}) {
  const [state, action, pending] = useActionState<CustomerFormState, FormData>(save, {});
  return (
    <form onSubmit={submitTo(action)} noValidate className="flex flex-col gap-3">
      <BackField fallback={backTo} />
      <div className="grid grid-cols-2 gap-2">
        <label className={label}>
          First name
          <input name="first_name" maxLength={40} defaultValue={initial.first_name} autoComplete="off" autoCapitalize="words" className={textBox} />
        </label>
        <label className={label}>
          Last name
          <input name="last_name" maxLength={60} defaultValue={initial.last_name} autoComplete="off" autoCapitalize="words" className={textBox} />
        </label>
      </div>
      <label className={label}>
        Customer ID
        <input {...id} defaultValue={initial.customer_id ?? ""} />
      </label>
      <label className={label}>
        Email
        <input name="contact_email" type="email" autoComplete="off" autoCapitalize="none" maxLength={254} defaultValue={initial.contact_email ?? ""} className={textBox} />
      </label>
      <label className={label}>
        Phone
        <input name="contact_phone" type="tel" autoComplete="off" maxLength={40} defaultValue={initial.contact_phone ?? ""} className={textBox} />
      </label>
      <label className={label}>
        Notes
        <input name="notes" autoComplete="off" maxLength={500} defaultValue={initial.notes ?? ""} className={textBox} />
      </label>
      <button type="submit" disabled={pending} className={btn}>
        {pending ? "Saving…" : "Save"}
      </button>
      <Said state={state} pending={pending} />
    </form>
  );
}

/** Changes one customer's ID, in their row. */
export function CustomerIdForm({ save, value }: { save: Save; value: string | null }) {
  const [state, action, pending] = useActionState<CustomerFormState, FormData>(save, {});
  return (
    <form onSubmit={submitTo(action)} noValidate className="flex flex-col gap-2">
      <label className={label}>
        Customer ID
        <input {...id} defaultValue={value ?? ""} />
      </label>
      <button type="submit" disabled={pending} className={btn}>
        {pending ? "Saving…" : "Save"}
      </button>
      <Said state={state} pending={pending} />
    </form>
  );
}
