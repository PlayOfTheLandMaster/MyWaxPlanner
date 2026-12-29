"use client";

import { startTransition, useActionState, useRef } from "react";
import { BackField } from "@/components/nav-trail";
import type { SkierFormState } from "./skier-actions";
import { BodyFields } from "@/components/body-fields";
import type { Body } from "@/lib/skiers/body";
import { splitName } from "@/lib/profile/name";
import { btn } from "@/components/ui";
import { useIsShop, useSay } from "@/components/shop/say";

type ContactInitial = {
  first_name: string | null;
  last_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  usual_technique: string | null;
  feedback_consent: boolean;
  /** Already worded for the reader's zone, by the page. */
  consentDate: string | null;
};

const field = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";

/** Add a skier (empties itself after each one, for adding a team quickly) or edit one. */
export function SkierForm({
  save,
  initial,
  submitLabel,
  years,
  backTo,
}: {
  save: (prev: SkierFormState, data: FormData) => Promise<SkierFormState>;
  initial?: { name: string; notes: string | null } & Body & Partial<ContactInitial>;
  submitLabel: string;
  years: number[];
  /** Editing: Save returns to the previous page, else here. Adding stays put, for adding a team quickly. */
  backTo?: string;
}) {
  const say = useSay();
  const shop = useIsShop();
  const formRef = useRef<HTMLFormElement>(null);
  // Stored as "Anna S."; edited as its two parts.
  const parts = splitName(initial?.name);
  // The whole last name when one was typed (Quick entry, or here), else the initial.
  const first = initial?.first_name || parts.first_name;
  const last = initial?.last_name || parts.last_initial;
  const hasContact = Boolean(initial?.contact_email || initial?.contact_phone || initial?.usual_technique || initial?.feedback_consent);
  const [state, action, pending] = useActionState<SkierFormState, FormData>(async (prev, data) => {
    const result = await save(prev, data);
    if (result.added && formRef.current) {
      formRef.current.reset();
      formRef.current.querySelector<HTMLInputElement>("input[name=first_name]")?.focus();
    }
    return result;
  }, {});

  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="flex flex-col gap-2"
    >
      {backTo && <BackField fallback={backTo} />}
      {/* The initial tells two skiers with one first name apart: Anna S. and Anna K. */}
      <div className="grid grid-cols-2 gap-2">
        <input
          name="first_name"
          required
          maxLength={40}
          defaultValue={first}
          placeholder="First name, e.g. Emma"
          aria-label={say("Skier's first name")}
          className={field}
        />
        <input
          name="last_initial"
          required
          maxLength={60}
          defaultValue={last}
          placeholder="Last name, or its initial"
          aria-label={say("Skier's last name, or its initial")}
          className={field}
        />
      </div>
      <input
        name="notes"
        maxLength={500}
        defaultValue={initial?.notes ?? ""}
        placeholder={shop ? "Notes (optional)" : "Notes (optional), e.g. U14, light skier"}
        aria-label="Notes"
        className={field}
      />
      <p className="text-sm text-muted">Shown as the first name and the last name&apos;s initial, such as Emma S.</p>
      <BodyFields initial={initial} years={years} />
      {/* A fold, never a conditional: a folded field must still be in the form, or Save clears it. */}
      <details open={hasContact} className="rounded-lg border border-line">
        <summary className="flex min-h-11 cursor-pointer list-none items-center px-3 font-semibold text-link">Contact and feedback (optional)</summary>
        <div className="flex flex-col gap-2 px-3 pb-3">
          <label className="flex flex-col gap-1 text-sm font-medium">
            Email
            <input name="contact_email" type="email" autoCapitalize="none" maxLength={254} defaultValue={initial?.contact_email ?? ""} className={field} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Phone
            <input name="contact_phone" type="tel" maxLength={40} defaultValue={initial?.contact_phone ?? ""} className={field} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Usually skis
            <select name="usual_technique" defaultValue={initial?.usual_technique ?? ""} className={field}>
              <option value="">Not set</option>
              <option value="classic">Classic</option>
              <option value="skate">Skate</option>
            </select>
          </label>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input type="checkbox" name="feedback_consent" defaultChecked={initial?.feedback_consent ?? false} className="size-5" />
            May be asked for feedback on a wax job, by link
          </label>
          {initial?.feedback_consent && initial.consentDate && <p className="text-sm text-muted">Agreed on {initial.consentDate}.</p>}
        </div>
      </details>
      <button type="submit" disabled={pending} className={btn}>
        {pending ? "Saving…" : submitLabel}
      </button>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {say(state.error)}
        </p>
      )}
      {state.added && (
        <p role="status" className="text-sm text-link">
          Added {state.added}. Add the next, or tap their name to add skis.
        </p>
      )}
    </form>
  );
}
