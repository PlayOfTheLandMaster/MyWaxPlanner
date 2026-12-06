import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { loadSkierContext } from "@/lib/skiers/current";
import { loadTodayVenue } from "@/lib/venues/today-load";
import { loadSnowCheck } from "@/lib/snow/load";
import { recordBlocker, RECORD_BLOCKED } from "@/lib/snow/check";
import { readerTimeZone } from "@/lib/reader-zone";
import { dayIn } from "@/lib/venues/today";
import { CARRY_WINDOW_DAYS, carryGroups, pairKey, rootOf, type CarryRow } from "@/lib/history/carry";
import { LocalTime } from "@/components/local-time";
import { carryOver } from "../history/actions";

export const metadata: Metadata = { title: "Record on skis previously waxed · My Wax Planner" };

/**
 * Record on skis previously waxed (the owner's idea, opened from Today): every
 * skier's pairs waxed in the last 10 days, grouped by skier. Tapping a pair
 * makes today's session on that wax, not re-waxed, with today's conditions,
 * to ski and rate (carryOver).
 */
export default function CarryPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-4 py-6">
      <Link href="/" className="-mb-3 inline-flex min-h-11 items-center self-start text-sm text-link underline">
        ← Today
      </Link>
      <div>
        <h1 className="text-2xl font-bold">Record on skis previously waxed</h1>
        <p className="text-sm text-muted">
          Pick the pair you&apos;re skiing on today, not re-waxed. The app makes today&apos;s session on that wax, with today&apos;s conditions, to
          ski and rate.
        </p>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Pairs />
      </Suspense>
    </main>
  );
}

async function Pairs() {
  const supabase = await createClient();
  const [who, today, snowCheck, tz] = await Promise.all([loadSkierContext(), loadTodayVenue(supabase), loadSnowCheck(supabase), readerTimeZone()]);
  const blocked = recordBlocker(today.id, snowCheck, today.day);
  // Ten days back from Today's date (the reader's), a day spare for time zones.
  const since = new Date(Date.parse(`${today.day}T00:00:00Z`) - (CARRY_WINDOW_DAYS + 1) * 86_400_000).toISOString();
  const { data, error } = await supabase
    .from("wax_session_list")
    .select("id, occurred_at, ski_id, ski_name, skier_id, skier_name, waxes, glide_rating, grip_rating, carried_from, carry_day")
    .eq("status", "completed")
    .gte("occurred_at", since)
    .neq("waxes", "")
    .order("occurred_at", { ascending: false })
    .limit(200);
  if (error) return <p className="text-danger">Could not read your sessions: {error.message}</p>;
  const rows = (data ?? []) as CarryRow[];
  const roots = [...new Set(rows.map(rootOf))];
  const daysOf = new Map<string, (number | null)[]>();
  if (roots.length) {
    const { data: days } = await supabase.from("wax_sessions").select("carried_from, carry_day").in("carried_from", roots);
    for (const d of days ?? []) {
      const k = d.carried_from as string;
      daysOf.set(k, [...(daysOf.get(k) ?? []), d.carry_day as number | null]);
    }
  }
  // Pairs with a session today in any state (an unrated day 3 included): not offered again.
  const { data: recent } = await supabase
    .from("wax_session_list")
    .select("occurred_at, ski_id, skier_id")
    .gte("occurred_at", new Date(Date.parse(`${today.day}T00:00:00Z`) - 86_400_000).toISOString());
  const busy = new Set(
    ((recent ?? []) as { occurred_at: string; ski_id: string | null; skier_id: string | null }[])
      .filter((r) => dayIn(new Date(r.occurred_at), tz) === today.day)
      .map(pairKey),
  );
  const groups = carryGroups(rows, (iso) => dayIn(new Date(iso), tz) === today.day, daysOf, who.me, busy);

  if (groups.length === 0) {
    // Pairs waxed lately that are left out only because they already have a
    // session today: say where they went, not "no skis" (the owner thought
    // they had been deleted).
    const skiedToday = carryGroups(rows, (iso) => dayIn(new Date(iso), tz) === today.day, daysOf, who.me).length > 0;
    if (skiedToday) {
      return (
        <p className="rounded-xl border border-line bg-surface p-4 text-muted">
          Every pair waxed in the last {CARRY_WINDOW_DAYS} days already has a session today. They&apos;re on the{" "}
          <Link href="/plan" className="text-link underline">
            Sessions
          </Link>{" "}
          tab, to ski and rate.
        </p>
      );
    }
    return (
      <p className="rounded-xl border border-line bg-surface p-4 text-muted">
        No skis waxed in the last {CARRY_WINDOW_DAYS} days, apart from today&apos;s. A wax job shows here from the day after it is rated.
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      {blocked && (
        <p role="alert" className="rounded-xl border border-line bg-surface p-4 text-sm">
          {RECORD_BLOCKED[blocked]} Today&apos;s session needs today&apos;s conditions.{" "}
          <Link href="/" className="text-link underline">
            Go to Today
          </Link>
        </p>
      )}
      {groups.map((g) => (
        <section key={g.skierId ?? "me"} aria-label={g.name} className="flex flex-col gap-2">
          <h2 className="font-semibold">{g.name}</h2>
          <ul className="flex flex-col gap-2">
            {g.pairs.map((p) => (
              <li key={p.row.id}>
                <form action={carryOver.bind(null, p.row.id)}>
                  <button
                    type="submit"
                    disabled={blocked !== null}
                    className="flex w-full flex-col items-start gap-0.5 rounded-xl border border-line bg-surface p-3 text-left active:bg-tile disabled:opacity-50"
                  >
                    <span className="flex w-full items-baseline justify-between gap-3">
                      <span className="min-w-0 truncate font-medium">{p.row.ski_name ?? "Skis not chosen"}</span>
                      <span className="shrink-0 rounded-full bg-tile px-2 text-xs">Today: day {p.nextDay}</span>
                    </span>
                    <span className="text-sm">{p.row.waxes}</span>
                    <span className="text-sm text-muted">
                      {p.row.carry_day ? `Last skied on it (day ${p.row.carry_day}) ` : "Waxed "}
                      <LocalTime iso={p.row.occurred_at} format="date" />
                      {p.row.glide_rating ? ` · glide ${p.row.glide_rating}/5` : ""}
                    </span>
                    {p.rewax && <span className="text-sm text-danger">Re-waxing is recommended: it is past day 5, or the last rating was low.</span>}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
