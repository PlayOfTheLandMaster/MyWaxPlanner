"use client";

import { startTransition, useActionState } from "react";
import { setStravaLink, type StravaState } from "@/app/(app)/session/actions";
import { SubmitButton } from "@/components/submit-button";

const field = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";

/**
 * A finished session's Strava activity: a button that opens it in Strava,
 * and a fold to add, change or remove the link. The activity is usually
 * uploaded after the rating, which is why this is here as well as on the card.
 * The link is checked twice before it is a button (readStravaLink and the
 * table's check), and opens in a new tab with no referrer.
 */
export function StravaCard({ sessionId, link }: { sessionId: string; link: string | null }) {
  const [state, action] = useActionState<StravaState, FormData>(setStravaLink.bind(null, sessionId), {});

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4" aria-labelledby="strava">
      <h2 id="strava" className="font-semibold">
        Strava activity link
      </h2>
      {link ? (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center justify-center self-start rounded-lg border border-accent px-4 font-semibold active:bg-tile"
        >
          View on Strava ↗
        </a>
      ) : (
        <p className="text-sm text-muted">None added. In Strava, open the activity, tap Share, then Copy link, and paste it here.</p>
      )}
      <details>
        <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm text-link underline">
          {link ? "Change or remove the link" : "Add a Strava link"}
        </summary>
        <form
          // Keyed on the saved link, so a save shows what is now true.
          key={link ?? ""}
          noValidate
          // Submitted by hand so a refused save keeps what was pasted (React empties a form after action={…}).
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            startTransition(() => action(data));
          }}
          className="flex flex-col gap-2 pt-2"
        >
          <label htmlFor="strava-url" className="text-sm font-semibold">
            Link to the activity
          </label>
          <input id="strava-url" name="strava_url" type="text" inputMode="url" defaultValue={link ?? ""} autoComplete="off" className={field} aria-describedby="strava-hint" />
          <p id="strava-hint" className="text-sm text-muted">
            {link ? "Empty the box and save to remove the link." : "For example https://strava.app.link/… or https://www.strava.com/activities/…"}
          </p>
          {state.error && (
            <p role="alert" className="text-sm text-danger">
              {state.error}
            </p>
          )}
          <SubmitButton pendingLabel="Saving…" className="min-h-11 self-start rounded-lg bg-accent px-4 font-semibold text-on-accent active:opacity-70 disabled:opacity-50">
            Save the link
          </SubmitButton>
        </form>
      </details>
    </section>
  );
}
