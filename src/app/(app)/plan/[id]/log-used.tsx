"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { SavePlanState } from "./actions";
import { mainBtn, stickyBar, textBox } from "@/components/ui";
import { panel } from "@/components/fold";

export type LogRow = {
  role: string;
  /** "Glide wax", "Kick wax": the layer, as the plan names it. */
  label: string;
  zone: "glide" | "grip";
  /** The plan's wax for this layer: a box row id, or "" for a gap. */
  suggested: string;
  /** Waxes in the box that suit the layer, suggested one first. */
  options: { id: string; name: string }[];
};

/**
 * "Log what I used" (the UX plan, 3.2): the plan's waxes, one row a layer,
 * each a list of the box's waxes that suit it, so a different wax is a pick,
 * never typing. Save records the job as waxed now.
 */
export function LogUsedForm({ rows, save, back }: { rows: LogRow[]; save: (prev: SavePlanState, form: FormData) => Promise<SavePlanState>; back: string }) {
  const [state, action, pending] = useActionState<SavePlanState, FormData>(save, {});
  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-bold">Log what I used</h2>
        <p className="text-sm text-muted">The suggested waxes are filled in. Change any you swapped, then Save. It is recorded as waxed now.</p>
      </div>
      <ul className={panel}>
        {rows.map((r) => (
          <li key={r.role} className="flex flex-col gap-1 px-4 py-3">
            <label htmlFor={`wax-${r.role}`} className="text-sm font-semibold">
              {r.zone === "glide" ? "Glide" : "Grip"} · {r.label}
            </label>
            <select id={`wax-${r.role}`} name={`wax:${r.role}`} defaultValue={r.suggested || "none"} className={textBox}>
              {r.options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                  {o.id === r.suggested ? " (suggested)" : ""}
                </option>
              ))}
              <option value="none">Didn&apos;t use this layer</option>
            </select>
          </li>
        ))}
      </ul>
      <Link href={back} className="inline-flex min-h-11 items-center self-start text-sm text-link underline">
        ← Back to the plan
      </Link>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <div className={stickyBar}>
        <button type="submit" disabled={pending} className={mainBtn}>
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
