"use client";

import { startTransition, useActionState, useState } from "react";
import { ConfirmDelete } from "@/components/confirm-delete";
import { panel } from "@/components/fold";
import type { BoxNameState } from "./actions";

const field = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";
const button = "min-h-11 shrink-0 rounded-lg bg-accent px-4 font-semibold text-on-accent active:opacity-70 disabled:opacity-60";

type Box = { id: string; name: string; count: number };
type Save = (prev: BoxNameState, data: FormData) => Promise<BoxNameState>;

/**
 * Named wax boxes (the enhancement batch, item 4): a list with each box's wax
 * count, Rename and Delete, and a box to add one. Waxes go into a box from the
 * wax's own page ("In boxes"); a plan picks a box on the skis screen.
 */
export function NamedBoxes({
  total,
  boxes,
  create,
  rename,
  remove,
}: {
  /** Every wax owned: "All my waxes", the fixed first row (the owner's request). */
  total: number;
  boxes: Box[];
  create: Save;
  rename: Record<string, Save>;
  remove: Record<string, () => Promise<void>>;
}) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">
        A named box is a set of your waxes, such as a race box or a travel kit. Put a wax in a box from its own page (tap the wax). When you
        plan a wax session, pick the box under <strong>Wax box</strong> and the app suggests only from it.
      </p>
      {/* All my waxes is not a row in wax_boxes: every wax is in it, so it has no
          Rename, Delete or tick, and it always comes first. */}
      <ul className={panel}>
        <li className="flex min-h-11 flex-col justify-center px-3 py-2">
          <span className="block font-medium">All my waxes</span>
          <span className="block text-sm text-muted">{waxCount(total)} · every wax you own, always</span>
        </li>
        {boxes.map((b) => (
          <BoxRow key={b.id} box={b} rename={rename[b.id]} remove={remove[b.id]} />
        ))}
      </ul>
      <NameForm save={create} label="Add a box" placeholder="Name, such as Race box" />
    </div>
  );
}

function BoxRow({ box, rename, remove }: { box: Box; rename: Save; remove: () => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  return (
    <li className="flex flex-col gap-2 px-3 py-2">
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{box.name}</span>
          <span className="block text-sm text-muted">{waxCount(box.count)}</span>
        </span>
        <button
          type="button"
          onClick={() => setEditing((e) => !e)}
          className="min-h-11 shrink-0 rounded-lg px-2 text-sm text-link underline active:bg-tile"
        >
          {editing ? "Cancel" : "Rename"}
        </button>
        <ConfirmDelete action={remove} label={box.name} />
      </div>
      {editing && <NameForm save={rename} label="Save" initial={box.name} onDone={() => setEditing(false)} />}
    </li>
  );
}

function NameForm({
  save,
  label,
  initial = "",
  placeholder,
  onDone,
}: {
  save: Save;
  label: string;
  initial?: string;
  placeholder?: string;
  onDone?: () => void;
}) {
  const [state, action, pending] = useActionState<BoxNameState, FormData>(async (prev, data) => {
    const next = await save(prev, data);
    if (next.done) onDone?.();
    return next;
  }, {});
  return (
    <form
      // Submitted by hand so a refused name stays in the box.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      // A new key once a name is saved: Add a box starts empty again.
      key={state.done ?? 0}
      className="flex flex-col gap-1"
    >
      <div className="flex gap-2">
        <input name="name" defaultValue={initial} placeholder={placeholder} maxLength={60} aria-label="Box name" className={field} />
        <button type="submit" disabled={pending} className={button}>
          {pending ? "Saving…" : label}
        </button>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
    </form>
  );
}

const waxCount = (n: number) => (n === 1 ? "1 wax" : `${n} waxes`);
