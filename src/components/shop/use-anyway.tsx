import { btnSecondary } from "@/components/ui";

/**
 * Under "Transaction … is already on a wax job for …": saves it all the same.
 * Not a submit button: Enter presses a form's first one, and a barcode scanner
 * types Enter, so a second scan would have said yes by itself.
 */
export function UseAnyway({ pending, onUse }: { pending: boolean; onUse: () => void }) {
  return (
    <button type="button" disabled={pending} onClick={onUse} className={`${btnSecondary} self-start`}>
      {pending ? "Saving…" : "Use it anyway"}
    </button>
  );
}
