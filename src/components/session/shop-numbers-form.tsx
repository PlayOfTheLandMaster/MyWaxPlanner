"use client";

import { startTransition, useActionState, useRef } from "react";
import type { LabelFormState } from "@/app/(app)/session/label-actions";
import { btn, textBox } from "@/components/ui";
import { UseAnyway } from "@/components/shop/use-anyway";

const label = "flex flex-col gap-1 text-sm font-medium";
// As printed on the shop's own paperwork: no capitals or corrections of the phone's.
const typed = { maxLength: 60, autoComplete: "off", autoCapitalize: "none", autoCorrect: "off", spellCheck: false, className: textBox };

/** Two text boxes. A barcode scanner types into them and presses Enter, which saves. */
export function ShopNumbersForm({
  save,
  customer,
  transaction,
}: {
  save: (prev: LabelFormState, form: FormData) => Promise<LabelFormState>;
  /** Null when the skier is in no shop, so there is nowhere to keep it. */
  customer: { value: string | null; hint: string } | null;
  transaction: string | null;
}) {
  const [state, action, pending] = useActionState<LabelFormState, FormData>(save, {});
  const formRef = useRef<HTMLFormElement>(null);
  const send = (allow?: string) => {
    if (!formRef.current) return;
    const data = new FormData(formRef.current);
    if (allow) data.set("allow_transaction", allow);
    startTransition(() => action(data));
  };
  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
      className="flex flex-col gap-3"
    >
      {customer && (
        <label className={label}>
          Customer ID
          <input name="customer_id" defaultValue={customer.value ?? ""} {...typed} />
          <span className="font-normal text-muted">{customer.hint}</span>
        </label>
      )}
      <label className={label}>
        Transaction number
        <input name="transaction_no" defaultValue={transaction ?? ""} {...typed} />
      </label>
      <button type="submit" disabled={pending} className={btn}>
        {pending ? "Saving…" : "Save"}
      </button>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      {state.sameNumber && <UseAnyway pending={pending} onUse={() => send(state.sameNumber)} />}
      {state.saved && !pending && (
        <p role="status" className="text-sm text-link">
          Saved.
        </p>
      )}
    </form>
  );
}
