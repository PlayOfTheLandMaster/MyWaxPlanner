"use client";

import { useSay } from "@/components/shop/say";
import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { fold } from "@/components/fold";
import { btn, textBox } from "@/components/ui";
import { KINDS, KIND_LABELS, MAX_MESSAGE, pageFor, type FeedbackPage } from "@/lib/app-feedback/pages";
import { sendFeedback, type FeedbackState } from "./actions";

const choice =
  "flex min-h-11 items-center justify-center rounded-lg border border-line bg-surface px-2 text-center text-sm font-semibold active:bg-tile has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-on-accent";

/**
 * "Feedback on this page", the last thing on every screen (the owner's
 * request, 22 December 2026). A fold on its own card, never a pop-up. Keyed on
 * the address, so another page opens with its own questions and an empty box.
 */
export function PageFeedback() {
  const pathname = usePathname();
  const page = pageFor(pathname);
  if (!page) return null;
  return (
    <aside aria-label="Feedback on this page" className="mx-auto w-full max-w-xl px-4 pb-6 print:hidden">
      <Fold key={pathname} page={page} />
    </aside>
  );
}

function Fold({ page }: { page: FeedbackPage }) {
  // A new number draws an empty form, for "Send another".
  const [n, setN] = useState(0);
  return (
    <details className={fold}>
      <summary className="flex min-h-11 cursor-pointer items-center px-4 text-sm font-semibold text-link active:bg-tile">Feedback on this page</summary>
      <FeedbackForm key={n} page={page} onAnother={() => setN(n + 1)} />
    </details>
  );
}

function FeedbackForm({ page, onAnother }: { page: FeedbackPage; onAnother: () => void }) {
  const [state, setState] = useState<FeedbackState>({});
  const [pending, start] = useTransition();
  const say = useSay();
  if (state.sent) {
    return (
      <div className="flex flex-col items-start gap-1 px-4 pb-3">
        <p role="status" className="font-semibold">
          Thank you. Your feedback was sent.
        </p>
        <button type="button" onClick={onAnother} className="min-h-11 text-sm text-link underline active:opacity-70">
          Send another
        </button>
      </div>
    );
  }
  return (
    <form
      noValidate
      onSubmit={(e) => {
        // Not a form action: React would empty the box when the save is refused.
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        start(async () => {
          const next = await sendFeedback(data).catch(() => ({ error: "Not sent. Check your connection and tap Send again." }));
          setState(next);
        });
      }}
      className="flex flex-col gap-4 px-4 pt-1 pb-4"
    >
      <input type="hidden" name="page" value={page.key} />
      <fieldset className="flex flex-col">
        <legend className="mb-2 text-sm font-medium">What kind of feedback is it?</legend>
        <div className="grid grid-cols-2 gap-2">
          {KINDS.map((k) => (
            <label key={k} className={choice}>
              <input type="radio" name="kind" value={k} className="sr-only" />
              {KIND_LABELS[k]}
            </label>
          ))}
        </div>
      </fieldset>
      {page.topics.length > 0 && (
        <label className="flex flex-col gap-1 text-sm font-medium">
          What is it about?
          <select name="about" defaultValue="" className={textBox}>
            <option value="">The whole page</option>
            {page.topics.map((t) => (
              <option key={t} value={t}>
                {say(t)}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="flex flex-col gap-1 text-sm font-medium">
        {say(page.ask)}
        <textarea name="message" rows={4} maxLength={MAX_MESSAGE} className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-base font-normal" />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={btn}>
        {pending ? "Sending…" : "Send"}
      </button>
      <p className="text-sm text-muted">
        Goes to the person who runs My Wax Planner, with your email address and the name of this page. To hide this link, turn it off in{" "}
        <Link href="/account/preferences" className="text-link underline">
          Your Preferences
        </Link>
        .
      </p>
    </form>
  );
}
