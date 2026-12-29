"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { btn, textBox } from "@/components/ui";
import type { Source } from "@/lib/sources/sources";
import { addCheck, saveSource, type SourceState } from "../actions";

const label = "flex flex-col gap-1 text-sm font-semibold";
const area = `${textBox} py-2 font-normal`;

export function SourceForm({ source }: { source: Source }) {
  const [state, action] = useActionState<SourceState, FormData>(saveSource.bind(null, source.id), {});
  return (
    <form action={action} noValidate className="flex flex-col gap-3 pb-2">
      <label className={label}>
        Links, one a line
        <textarea name="urls" rows={3} defaultValue={state.typed?.urls ?? source.urls.join("\n")} inputMode="url" autoCapitalize="none" autoCorrect="off" className={area} />
      </label>
      <label className={label}>
        What we take
        <textarea name="gives" rows={3} defaultValue={state.typed?.gives ?? source.gives} className={area} />
      </label>
      <label className={label}>
        Rules
        <textarea name="rules" rows={3} defaultValue={state.typed?.rules ?? source.rules} className={area} />
      </label>
      <label className={label}>
        Notes for next time
        <textarea name="notes" rows={4} defaultValue={state.typed?.notes ?? source.notes} className={area} />
      </label>
      <Problem state={state} />
      <SubmitButton className={`${btn} self-start`} pendingLabel="Saving…">
        Save
      </SubmitButton>
    </form>
  );
}

export function CheckForm({ id, today }: { id: string; today: string }) {
  const [state, action] = useActionState<SourceState, FormData>(addCheck.bind(null, id), {});
  return (
    <form action={action} noValidate className="flex flex-col gap-3 px-4 pb-4">
      <label className={label}>
        Date checked
        <input name="checked_on" type="date" defaultValue={state.typed?.checked_on ?? today} max={today} className={`${textBox} font-normal`} />
      </label>
      <label className={label}>
        What changed (optional)
        <textarea name="changes" rows={3} defaultValue={state.typed?.changes} className={area} />
      </label>
      <Problem state={state} />
      <SubmitButton className={`${btn} self-start`} pendingLabel="Saving…">
        Save check
      </SubmitButton>
    </form>
  );
}

function Problem({ state }: { state: SourceState }) {
  return state.error ? (
    <p role="alert" className="text-sm text-danger">
      {state.error}
    </p>
  ) : null;
}
