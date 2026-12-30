"use client";

import { ConfirmDelete } from "@/components/confirm-delete";
import { panel } from "@/components/fold";
import { btnSecondary, mainBtn } from "@/components/ui";
import { draftSummary, type UnfinishedDraft } from "@/lib/history/draft";
import type { FormOptions } from "@/lib/history/load";

/**
 * A shop's customer with a wax job begun today and not finished: is this that
 * one, or another pair? (The owner's point, 30 December 2026: a customer may
 * bring a second pair later the same day, and the form used to come back
 * filled in with the first.) Another pair leaves the unfinished one as it is.
 */
export function UnfinishedJobs({
  jobs,
  options,
  who,
  onCarryOn,
  onNew,
  onDelete,
}: {
  jobs: UnfinishedDraft[];
  options: FormOptions;
  who: string;
  onCarryOn: (job: UnfinishedDraft) => void;
  onNew: () => void;
  onDelete: (job: UnfinishedDraft) => void;
}) {
  return (
    <section aria-labelledby="unfinished-h" className="flex flex-col gap-3">
      <h2 id="unfinished-h">{jobs.length === 1 ? "An unfinished wax job" : `${jobs.length} unfinished wax jobs`}</h2>
      <ul className={panel}>
        <li className="px-4 py-3 text-sm">Begun for {who} on this device today and not finished. {jobs.length === 1 ? "Are you back to those skis, or is it another pair?" : "Are you back to one of those pairs, or is it another?"}</li>
        {jobs.map((j) => {
          const { ski, waxes, transaction, at } = draftSummary(j.draft, options);
          return (
            <li key={j.name} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
              <div className="min-w-0 flex-1 basis-40">
                <p className="font-semibold wrap-anywhere">{ski?.replace(`${who}: `, "") ?? "Skis not chosen yet"}</p>
                <p className="text-sm wrap-anywhere text-muted">{waxes.length > 0 ? waxes.join(", ") : "No wax chosen yet"}</p>
                {(transaction || at) && (
                  <p className="text-sm wrap-anywhere text-muted">
                    {[transaction && `Transaction ${transaction}`, at && `Left at ${new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`].filter(Boolean).join(" · ")}
                  </p>
                )}
              </div>
              <button type="button" onClick={() => onCarryOn(j)} className={btnSecondary}>
                Carry on
              </button>
              <ConfirmDelete icon label={`the unfinished wax job on ${ski ?? "no skis yet"}`} action={async () => onDelete(j)} />
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={onNew} className={mainBtn}>
        Wax another pair
      </button>
    </section>
  );
}
