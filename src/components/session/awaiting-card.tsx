import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { loadTodayVenue } from "@/lib/venues/today-load";
import { loadSnowCheck } from "@/lib/snow/load";
import { recordBlocker, RECORD_BLOCKED } from "@/lib/snow/check";
import { skiOnItToday } from "@/app/(app)/history/actions";
import { LocalTime } from "@/components/local-time";

/**
 * A wax job recorded as not skied yet (the owner's request): when it was
 * waxed, and Skied today, which gives it today's venue, time and
 * forecast. It waits for Today's Skiing Conditions, as Record a wax job does.
 */
export async function AwaitingCard({ sessionId, waxedAt }: { sessionId: string; waxedAt: string }) {
  const supabase = await createClient();
  const [today, snowCheck] = await Promise.all([loadTodayVenue(supabase), loadSnowCheck(supabase)]);
  const blocked = recordBlocker(today.id, snowCheck, today.day);
  return (
    <section className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4" aria-label="Not skied yet">
      <p>
        Waxed <LocalTime iso={waxedAt} format="date" />, not skied on yet.
      </p>
      <p className="text-sm text-muted">
        {/* The owner's wording. */}
        On the day you ski, tap Skied today: it uses Today&apos;s location, forecast and Skiing Conditions, and then you rate it after
        skiing.
      </p>
      {blocked ? (
        <>
          <span
            aria-disabled
            className="flex min-h-14 items-center justify-center rounded-xl bg-accent px-4 text-lg font-bold text-on-accent opacity-50"
          >
            Skied today
          </span>
          <p className="text-sm text-muted">
            {RECORD_BLOCKED[blocked]}{" "}
            <Link href="/" className="text-link underline">
              Go to Today
            </Link>
          </p>
        </>
      ) : (
        <form action={skiOnItToday.bind(null, sessionId, "session")}>
          <button
            type="submit"
            className="flex min-h-14 w-full items-center justify-center rounded-xl bg-accent px-4 text-lg font-bold text-on-accent active:opacity-70"
          >
            Skied today
          </button>
        </form>
      )}
    </section>
  );
}
