"use client";

import { useActionState } from "react";
import { recordPastDay, type PastDayState } from "@/app/(app)/history/actions";
import { SnowFields, type SnowInitial } from "@/components/snow-check-form";
import { SubmitButton } from "@/components/submit-button";

/** That day's snow, and Save: the session is made and opens on How did it go?. */
export function PastDayForm({
  pick,
  first,
  day,
  part,
  venueId,
  estimate,
  initial,
}: {
  pick: string;
  first: boolean;
  day: string;
  part: string;
  venueId: string;
  /** The estimate the fields were filled from: a different temperature saved is a reading. */
  estimate: number | null;
  initial: SnowInitial;
}) {
  const [state, action] = useActionState<PastDayState, FormData>(recordPastDay, {});
  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="pick" value={pick} />
      {first && <input type="hidden" name="first" value="1" />}
      <input type="hidden" name="day" value={day} />
      <input type="hidden" name="part" value={part} />
      <input type="hidden" name="venue_id" value={venueId} />
      <input type="hidden" name="snow_temp_estimate" value={estimate ?? ""} />
      <SnowFields initial={initial} tempHint="Estimate from that day's weather. If you measured it, type your reading." />
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <SubmitButton
        pendingLabel="Saving…"
        className="min-h-11 rounded-lg bg-accent px-4 font-semibold text-on-accent active:opacity-70 disabled:opacity-50"
      >
        Save and rate it
      </SubmitButton>
    </form>
  );
}
