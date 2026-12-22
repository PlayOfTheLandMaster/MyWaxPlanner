import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { loadSkierContext } from "@/lib/skiers/current";
import { loadTodayVenue } from "@/lib/venues/today-load";
import { loadSnowCheck } from "@/lib/snow/load";
import { recordBlocker, RECORD_BLOCKED } from "@/lib/snow/check";
import { readerTimeZone } from "@/lib/reader-zone";
import { dayIn } from "@/lib/venues/today";
import { CARRY_WINDOW_DAYS, carryGroups, pairKey, rootOf, skiOrdinal, undoable, type CarryRow } from "@/lib/history/carry";
import { LocalTime } from "@/components/local-time";
import { SkierPicker } from "@/components/skier-picker";
import { carryOver, skiOnItToday, undoPick } from "../history/actions";
import { stillOnSkis } from "@/lib/history/awaiting";
import { addDays, dayLabel, pastDays, readPastDay, PAST_DAYS } from "@/lib/history/past-day";
import { NavSelect } from "./nav-select";
import { pageMain } from "@/components/ui";

export const metadata: Metadata = { title: "Record on skis previously waxed · My Wax Planner" };

/**
 * Record on skis previously waxed (the owner's idea, opened from Today): the
 * pairs waxed in the last 30 days of the skier picked on Today, and only
 * theirs (the owner's call: the list once showed every skier's pairs). The
 * skier photos at the top pick who that is, here and on Today alike (the
 * owner's request: with the account holder picked, Anna's skis were missing
 * and the way to her was a small link back to Today). Tapping a pair
 * makes today's session on that wax, not re-waxed, with today's conditions,
 * to ski and rate (carryOver).
 */
export default function CarryPage({ searchParams }: PageProps<"/carry">) {
  return (
    <main className={pageMain}>
      <Link href="/" className="-mb-3 inline-flex min-h-11 items-center self-start text-sm text-link underline">
        ← Today
      </Link>
      <div>
        <h1 className="text-2xl font-bold">Record on skis previously waxed</h1>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Pairs searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Pairs({ searchParams }: { searchParams: PageProps<"/carry">["searchParams"] }) {
  const supabase = await createClient();
  const [sp, who, today, snowCheck, tz] = await Promise.all([
    searchParams,
    loadSkierContext(),
    loadTodayVenue(supabase),
    loadSnowCheck(supabase),
    readerTimeZone(),
  ]);
  // "Skied on another day" (the owner's request, 9 December): a day up to
  // PAST_DAYS back, recorded afterwards. Null is today, as before. A past
  // day needs none of Today's conditions: the next screen asks that day's.
  const past = readPastDay(sp.day, today.day);
  const onDay = past ?? today.day;
  const isOn = (iso: string) => dayIn(new Date(iso), tz) === onDay;
  const blocked = past ? null : recordBlocker(today.id, snowCheck, today.day);
  const when = (
    <div className="flex flex-col gap-1">
      <NavSelect
        label="When did you ski?"
        name="day"
        value={past ?? ""}
        options={[{ value: "", label: "Today" }, ...pastDays(today.day).map((d) => ({ value: d, label: dayLabel(d) }))]}
      />
      <p className="text-sm text-muted">
        {past
          ? `Pick the pair you skied on ${dayLabel(past)}. Next you say morning or afternoon, where, and the snow that day; the app looks up that day's weather.`
          : // The owner's wording (9 December).
            `Pick the pair you used on the day you skied on them. The app applies the selected day's conditions. Pick the day, up to ${PAST_DAYS} days back.`}
      </p>
    </div>
  );
  // Where a past day's card leads: that day's conditions, then the rating.
  const dayHref = (id: string, first: boolean) => `/carry/day?pick=${id}&day=${past}${first ? "&first=1" : ""}`;
  const chip = past ? dayLabel(past) : "Today";
  // Only the skier picked on Today ("me" is the account holder's own skis, skier_id null).
  const skierId = who.current?.id ?? null;
  const whose = who.current ? who.current.name : null;
  // Whose skis: the same picker as Today's, so a squad of 15 is the account
  // holder, four recent picks and a search, not three rows of photos.
  const picker =
    who.skiers.length > 0 ? (
      <SkierPicker skiers={who.skiers} current={who.key} me={who.me} mePhoto={who.mePhoto} returnTo="/carry" />
    ) : null;
  // Ten days back from the day skied (the reader's), a day spare for time zones.
  const since = new Date(Date.parse(`${onDay}T00:00:00Z`) - (CARRY_WINDOW_DAYS + 1) * 86_400_000).toISOString();
  // Only what came before the day skied: the wax on the skis that day.
  const upTo = `${addDays(onDay, 2)}T00:00:00Z`;
  const list = supabase
    .from("wax_session_list")
    .select("id, occurred_at, ski_id, ski_name, skier_id, skier_name, waxes, glide_rating, grip_rating, durability_rating, carried_from, carry_day");
  const { data, error } = await (skierId ? list.eq("skier_id", skierId) : list.is("skier_id", null))
    .eq("status", "completed")
    .gte("occurred_at", since)
    .lt("occurred_at", upTo)
    .neq("waxes", "")
    .order("occurred_at", { ascending: false })
    .limit(200);

  if (error) return <p className="text-danger">Could not read your sessions: {error.message}</p>;
  const rows = ((data ?? []) as CarryRow[]).filter((r) => !past || dayIn(new Date(r.occurred_at), tz) < past);
  const roots = [...new Set(rows.map(rootOf))];
  const daysOf = new Map<string, (number | null)[]>();
  if (roots.length) {
    const { data: days, error: daysError } = await supabase.from("wax_sessions").select("carried_from, carry_day, occurred_at").in("carried_from", roots);
    if (daysError) throw new Error(`Could not read the later days: ${daysError.message}`);
    // For a past day, only the days before it count: it takes the next number, and the database renumbers those after.
    for (const d of (days ?? []).filter((d) => !past || dayIn(new Date(d.occurred_at as string), tz) < past)) {
      const k = d.carried_from as string;
      daysOf.set(k, [...(daysOf.get(k) ?? []), d.carry_day as number | null]);
    }
  }
  // Pairs with a session that day not rated yet (an unrated day 3): not offered
  // again. A rated one today is offered as a second ski today (the owner's
  // request); a past day still takes one session a pair.
  const { data: recent, error: recentError } = await supabase
    .from("wax_session_list")
    .select("occurred_at, ski_id, skier_id, status")
    .gte("occurred_at", new Date(Date.parse(`${onDay}T00:00:00Z`) - 86_400_000).toISOString())
    .lt("occurred_at", upTo);
  // Each of these reads decides what is offered: a failed one would quietly
  // drop a section and leave "No skis waxed lately", so it is said instead.
  if (recentError) throw new Error(`Could not read today's sessions: ${recentError.message}`);
  const busy = new Set(
    ((recent ?? []) as { occurred_at: string; ski_id: string | null; skier_id: string | null; status: string }[])
      .filter((r) => isOn(r.occurred_at) && (!!past || r.status !== "completed"))
      .map(pairKey),
  );
  const groups = carryGroups(rows, isOn, daysOf, who.me, busy);

  // Pairs waxed for a future ski and not skied yet (the owner looked for them
  // here): today is their first day, made by Skied today, not by a
  // later day. Only while that wax is still on the skis, and not when the
  // pair already has a session today.
  const waitingQ = supabase.from("wax_sessions").select("id, ski_id, waxed_at").eq("awaiting_ski", true).eq("status", "planned");
  const { data: waiting, error: waitingError } = await (skierId ? waitingQ.eq("skier_id", skierId) : waitingQ.is("skier_id", null));
  if (waitingError) throw new Error(`Could not read the wax jobs waiting to be skied: ${waitingError.message}`);
  let future: { id: string; ski_id: string | null; waxed_at: string | null }[] = ((waiting ?? []) as { id: string; ski_id: string | null; waxed_at: string | null }[])
    // For a past day, only skis waxed by then.
    .filter((f) => !past || (f.waxed_at !== null && dayIn(new Date(f.waxed_at), tz) <= past));
  const futurePairs = [...new Set(future.map((f) => f.ski_id).filter((x): x is string => !!x))];
  if (futurePairs.length) {
    const { data: waxings, error: waxingsError } = await supabase.from("wax_sessions").select("id, ski_id, waxed_at").in("ski_id", futurePairs).not("waxed_at", "is", null);
    if (waxingsError) throw new Error(`Could not read when the skis were waxed: ${waxingsError.message}`);
    future = stillOnSkis(future, (waxings ?? []) as typeof future);
  }
  const { data: futureRows, error: futureError } = future.length
    ? await supabase.from("wax_session_list").select("id, ski_id, ski_name, skier_id, skier_name, waxes").in("id", future.map((f) => f.id))
    : { data: [], error: null };
  if (futureError) throw new Error(`Could not read the wax jobs waiting to be skied: ${futureError.message}`);
  const firstDays = ((futureRows ?? []) as { id: string; ski_id: string | null; ski_name: string | null; skier_id: string | null; skier_name: string | null; waxes: string }[])
    .filter((r) => !busy.has(pairKey(r)))
    .map((r) => ({ ...r, waxed_at: future.find((f) => f.id === r.id)?.waxed_at ?? null }))
    .sort((a, b) => (a.skier_name ?? who.me).localeCompare(b.skier_name ?? who.me) || (a.ski_name ?? "").localeCompare(b.ski_name ?? ""));

  // A pair waxed for a future ski since its last skied wax job carries the
  // new wax, not the old one: offer it only for its first day, above.
  const rewaxed = (skiId: string | null, since: string) =>
    !!skiId && future.some((f) => f.ski_id === skiId && f.waxed_at !== null && f.waxed_at > since);
  for (const g of groups) g.pairs = g.pairs.filter((p) => !rewaxed(p.row.ski_id, p.row.occurred_at));
  const shownGroups = groups.filter((g) => g.pairs.length > 0);

  // Pairs already picked today, still untouched: kept on the list with Open
  // and Undo, so a pair picked by mistake is not lost from it (the owner went
  // back and found the pair gone).
  const startedQ = supabase
    .from("wax_sessions")
    .select("id, status, done_at, carry_day, awaiting_ski, waxed_at, occurred_at, ski:skis (name)")
    .eq("status", "planned")
    .gte("occurred_at", new Date(Date.parse(`${today.day}T00:00:00Z`) - 86_400_000).toISOString());
  const { data: startedRows, error: startedError } = await (skierId ? startedQ.eq("skier_id", skierId) : startedQ.is("skier_id", null));
  if (startedError) throw new Error(`Could not read the pairs picked today: ${startedError.message}`);
  const started = (
    (startedRows ?? []) as unknown as {
      id: string;
      status: string;
      done_at: string | null;
      carry_day: number | null;
      awaiting_ski: boolean;
      waxed_at: string | null;
      occurred_at: string;
      ski: { name: string } | null;
    }[]
  ).filter((r) => !past && dayIn(new Date(r.occurred_at), tz) === today.day && undoable(r));

  if (shownGroups.length === 0 && firstDays.length === 0 && started.length === 0) {
    // Pairs waxed lately that are left out only because they already have a
    // session today: say where they went, not "no skis" (the owner thought
    // they had been deleted).
    const skiedToday = carryGroups(rows, isOn, daysOf, who.me).length > 0;
    if (skiedToday) {
      return (
        <div className="flex flex-col gap-5">
          {picker}
          {when}
          <p className="rounded-xl border border-line bg-surface p-4 text-muted">
            Every pair {whose ? `of ${whose}'s` : "of yours"} waxed in the {CARRY_WINDOW_DAYS} days before {past ? dayLabel(past) : "today"} already has a session{" "}
            {past ? "that day" : "today"}. They&apos;re on the{" "}
          <Link href="/plan" className="text-link underline">
            Sessions
          </Link>{" "}
          tab, to ski and rate.
          </p>
        </div>
      );
    }
    return (
      <div className="flex flex-col gap-5">
        {picker}
        {when}
        <p className="rounded-xl border border-line bg-surface p-4 text-muted">
          {whose ? `None of ${whose}'s skis were` : "None of your skis were"} waxed in the {CARRY_WINDOW_DAYS} days before{" "}
          {past ? dayLabel(past) : "today, apart from today's"}. A wax job shows here from the day after it is rated.
          {picker ? " To see another skier's, pick them above." : ""}
        </p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      {/* Whose skis these are: the skier picked on Today, the only one listed. */}
      {picker}
      {when}
      {blocked && (
        <p role="alert" className="rounded-xl border border-line bg-surface p-4 text-sm">
          {RECORD_BLOCKED[blocked]} Today&apos;s session needs today&apos;s conditions.{" "}
          <Link href="/" className="text-link underline">
            Go to Today
          </Link>
        </p>
      )}
      {started.length > 0 && (
        <section aria-label="Picked today" className="flex flex-col gap-2">
          <h2 className="font-semibold">Picked today</h2>
          <ul className="flex flex-col gap-2">
            {started.map((r) => (
              <li key={r.id} className="flex items-center gap-2 rounded-xl border border-line bg-surface p-3">
                <Link href={`/session/${r.id}`} className="flex min-h-11 min-w-0 flex-1 flex-col justify-center active:bg-tile">
                  <span className="truncate font-medium">{r.ski?.name ?? "Skis not chosen"}</span>
                  <span className="text-sm text-muted">{r.carry_day ? `Today: day ${r.carry_day}` : "Today: day 1"} · open it →</span>
                </Link>
                <form action={undoPick.bind(null, r.id)} className="shrink-0">
                  <SubmitButton
                    pendingLabel="Undoing…"
                    className="min-h-11 rounded-lg border border-accent px-3 text-sm font-semibold text-link active:bg-tile disabled:opacity-60"
                  >
                    Undo
                  </SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}
      {firstDays.length > 0 && (
        <section aria-label="Waxed for a future ski" className="flex flex-col gap-2">
          <h2 className="font-semibold">Waxed for a future ski, not skied on yet</h2>
          <ul className="flex flex-col gap-2">
            {firstDays.map((r) => (
              <li key={r.id}>
                <PairCard blocked={blocked} href={past ? dayHref(r.id, true) : undefined} action={skiOnItToday.bind(null, r.id, "carry")}>
                  <span className="flex w-full items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate font-medium">
                      {r.ski_name ?? "Skis not chosen"}
                    </span>
                    <span className="shrink-0 rounded-full bg-tile px-2 text-xs">{chip}: day 1</span>
                  </span>
                  {r.waxes && <span className="text-sm">{r.waxes}</span>}
                  {r.waxed_at && (
                    <span className="text-sm text-muted">
                      Waxed <LocalTime iso={r.waxed_at} format="date" />, not skied on yet
                    </span>
                  )}
                </PairCard>
              </li>
            ))}
          </ul>
        </section>
      )}
      {shownGroups.map((g) => (
        <section key={g.skierId ?? "me"} aria-label={g.name} className="flex flex-col gap-2">
          {/* One skier's pairs only (the one picked on Today), so the heading
              says what these are, not whose (the owner's wording). */}
          <h2 className="font-semibold">Waxed and already skied on</h2>
          <ul className="flex flex-col gap-2">
            {g.pairs.map((p) => (
              <li key={p.row.id}>
                <PairCard blocked={blocked} href={past ? dayHref(p.row.id, false) : undefined} action={carryOver.bind(null, p.row.id, "carry")}>
                  <span className="flex w-full items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate font-medium">{p.row.ski_name ?? "Skis not chosen"}</span>
                    <span className="shrink-0 rounded-full bg-tile px-2 text-xs">
                      {p.again > 0 ? `${chip}: ${skiOrdinal(p.again + 1)} ski` : `${chip}: day ${p.nextDay}`}
                    </span>
                  </span>
                  <span className="text-sm">{p.row.waxes}</span>
                  <span className="text-sm text-muted">
                    {p.again > 0 ? "Skied on it earlier today" : p.row.carry_day ? `Last skied on it (day ${p.row.carry_day}) ` : "Waxed "}
                    {p.again === 0 && <LocalTime iso={p.row.occurred_at} format="date" />}
                    {p.row.glide_rating ? ` · glide ${p.row.glide_rating}/5` : ""}
                  </span>
                  {p.rewax && <span className="text-sm text-danger">Re-waxing is recommended: it is past day 5, or the last rating (glide, grip or Lasted) was low.</span>}
                </PairCard>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/**
 * One pair to pick. While today's location or Skiing Conditions are missing
 * the card was a disabled button, and on the owner's iPhone a tap on it did
 * nothing at all (9 December: the conditions were from two days before; the
 * note saying so sat at the top of the page, out of sight). Now a waiting card
 * says why on the card itself and takes the tap to Today, where the fix is,
 * drawn like Today's own waiting buttons: tile, dark text, accent outline.
 */
function PairCard({
  blocked,
  href,
  action,
  children,
}: {
  blocked: keyof typeof RECORD_BLOCKED | null;
  /** A past day: the card opens that day's conditions instead of saving at once. */
  href?: string;
  action: (formData: FormData) => void | Promise<void>;
  children: ReactNode;
}) {
  if (href) {
    return (
      <Link href={href} className="flex w-full flex-col items-start gap-0.5 rounded-xl border border-line bg-surface p-3 text-left active:bg-tile">
        {children}
      </Link>
    );
  }
  if (blocked) {
    return (
      <Link href="/" className="flex w-full flex-col items-start gap-0.5 rounded-xl border border-accent bg-tile p-3 text-left active:opacity-70">
        {children}
        <span className="text-sm font-semibold">{RECORD_BLOCKED[blocked]} Tap to go to Today.</span>
      </Link>
    );
  }
  return (
    <form action={action}>
      <SubmitButton
        pendingNote="Starting today's session…"
        className="flex w-full flex-col items-start gap-0.5 rounded-xl border border-line bg-surface p-3 text-left active:bg-tile disabled:opacity-50 aria-busy:opacity-100"
      >
        {children}
      </SubmitButton>
    </form>
  );
}
