import type React from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { loadSkierContext, shownIn } from "@/lib/skiers/current";
import { loadShop } from "@/lib/shop/load";
import { LocalTime } from "@/components/local-time";
import { TECHNIQUE_LABELS } from "@/lib/skis/input";
import { stageOf } from "@/lib/history/stage";
import { deleteSession } from "@/app/(app)/history/actions";
import { ConfirmDelete } from "@/components/confirm-delete";
import { markDone } from "@/app/(app)/session/actions";
import { splitByDay } from "@/lib/history/groups";
import { readerTimeZone } from "@/lib/reader-zone";
import { stillOnSkis } from "@/lib/history/awaiting";
import { panel } from "@/components/fold";

const NEXT: Record<string, string> = { wax: "Wax it", ski: "Ready to ski", rate: "Rate it" };

/**
 * Planned sessions for everyone the account waxes for, each named, at the
 * Sessions tab (a coach preps the whole squad's skis at once): "Current sessions" are today's and later ones; "Unrated sessions" are
 * from an earlier day, skied and never rated. "Today" is the reader's own
 * (lib/reader-zone), not the server's UTC.
 */
export async function ContinueList({ empty = null }: { empty?: React.ReactNode } = {}) {
  const supabase = await createClient();
  const [who, shop] = await Promise.all([loadSkierContext(), loadShop()]);
  const q = supabase
    .from("wax_sessions")
    .select("id, occurred_at, technique, event_name, waxed_at, done_at, awaiting_ski, ski_id, skier_id, transaction_no, ski:skis (name), venue:venues (name), skier:skiers (name)")
    .eq("status", "planned");
  const { data, error } = await q.order("occurred_at", { ascending: false }).limit(60);
  // A failed read must not fall through to "No sessions under way": that reads
  // as sessions lost. The error page says what happened and offers Try again.
  if (error) throw new Error(`Could not read your sessions: ${error.message}`);
  const rows = (data ?? []).map((r) => ({
    id: r.id as string,
    occurred_at: r.occurred_at as string,
    technique: r.technique as "classic" | "skate",
    event_name: r.event_name as string | null,
    waxed_at: r.waxed_at as string | null,
    done_at: r.done_at as string | null,
    // Only worth saying when the account waxes for more than one person.
    skier_name: who.skiers.length > 0 ? (shownIn(who, r.skier_id, (r.skier as unknown as { name: string } | null)?.name) ?? who.me) : null,
    venue_name: (r.venue as unknown as { name: string } | null)?.name ?? null,
    awaiting_ski: r.awaiting_ski === true,
    ski_id: r.ski_id as string | null,
    transaction_no: r.transaction_no as string | null,
    ski_name: (r.ski as unknown as { name: string } | null)?.name ?? null,
  }));

  // A shop's job is finished once waxed, and leaves this list (the owner's rule).
  if (shop) {
    const open = rows.filter((r) => !r.waxed_at);
    if (open.length === 0) return empty;
    return (
      <section aria-labelledby="open-h" className="flex flex-col gap-2">
        <h2 id="open-h" className="text-lg font-semibold">
          Not finished yet
        </h2>
        <ul className={panel}>
          {open.map((r) => (
            <li key={r.id} className="flex items-center gap-1 pr-2">
              <Link href={r.awaiting_ski ? `/history/${r.id}/edit` : `/session/${r.id}`} className="flex min-w-0 flex-1 items-center justify-between gap-3 p-4 active:bg-tile">
                <span className="min-w-0">
                  <span className="block font-semibold wrap-anywhere">{r.skier_name}</span>
                  <span className="block text-sm wrap-anywhere">{[r.ski_name, r.transaction_no && `Transaction ${r.transaction_no}`].filter(Boolean).join(" · ")}</span>
                  <span className="block text-sm text-muted">
                    Taken in <LocalTime iso={r.occurred_at} format="date" />
                  </span>
                </span>
                <span className="shrink-0 text-sm font-semibold text-link">Finish →</span>
              </Link>
              <ConfirmDelete action={deleteSession.bind(null, r.id, "/plan")} label={`${r.skier_name}'s wax job`} icon />
            </li>
          ))}
        </ul>
      </section>
    );
  }

  // Waxed, not skied on yet: listed on their own, and only while that wax is
  // still on the skis (a pair waxed again since drops its older job).
  const waiting = rows.filter((r) => r.awaiting_ski);
  let ready = waiting;
  const pairs = [...new Set(waiting.map((r) => r.ski_id).filter((x): x is string => !!x))];
  if (pairs.length) {
    const { data: waxings, error: waxingsError } = await supabase.from("wax_sessions").select("id, ski_id, waxed_at").in("ski_id", pairs).not("waxed_at", "is", null);
    if (waxingsError) throw new Error(`Could not read when the skis were waxed: ${waxingsError.message}`);
    ready = stillOnSkis(waiting, (waxings ?? []) as { id: string; ski_id: string | null; waxed_at: string | null }[]);
  }
  const under = rows.filter((r) => !r.awaiting_ski);
  if (under.length === 0 && ready.length === 0) return empty;

  const now = new Date();
  const { current, unrated } = splitByDay(under, now, await readerTimeZone());
  return (
    <>
      {current.length > 0 && (
        <Group id="current-h" title="Current sessions" note="Today's and coming up. Tap one to open it, or Done Skiing when it's skied." rows={current} now={now} offerDone />
      )}
      {ready.length > 0 && (
        <Group
          id="waiting-h"
          title="Waxed, not skied on yet"
          note="Wax jobs recorded before the day they're skied. Open a session and tap Skied today on that day."
          rows={ready}
          now={now}
        />
      )}
      {unrated.length > 0 && (
        <Group id="unrated-h" title="Unrated sessions" note="From previous days and not yet rated. The ratings are used to build a history that is used to improve recommendations for future wax sessions." rows={unrated} now={now} />
      )}
    </>
  );
}

type Row = {
  id: string;
  occurred_at: string;
  technique: "classic" | "skate";
  event_name: string | null;
  waxed_at: string | null;
  done_at: string | null;
  venue_name: string | null;
  skier_name: string | null;
  awaiting_ski: boolean;
  ski_name: string | null;
};

function Group({ id, title, note, rows, now, offerDone = false }: { id: string; title: string; note: string; rows: Row[]; now: Date; offerDone?: boolean }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <div>
        <h2 id={id} className="text-lg font-semibold">
          {title}
        </h2>
        <p className="text-sm text-muted">{note}</p>
      </div>
      {/* One panel per group, a row per session (the owner's redesign, step 3). */}
      <ul className={panel}>
        {rows.map((r) => {
          const stage = stageOf({ status: "planned", occurred_at: r.occurred_at, waxed_at: r.waxed_at, done_at: r.done_at, awaiting_ski: r.awaiting_ski }, now);
          // A job not skied yet has no venue: the pair names it.
          const title = r.awaiting_ski ? (r.ski_name ?? `${TECHNIQUE_LABELS[r.technique]} skis`) : (r.event_name ?? r.venue_name ?? `${TECHNIQUE_LABELS[r.technique]} session`);
          return (
            <li
              key={r.id}
              // Coloured as on the session page: blue while waxing or skiing,
              // green once skied and waiting for its rating; a tint and an edge
              // on each row of the panel. One background class only
              // (CLAUDE.md, Tailwind).
              className={`flex items-center gap-1 border-l-4 pr-2 ${stage === "rate" ? "border-l-done-edge bg-done" : "border-l-active-edge bg-active"}`}
            >
              <Link
                href={`/session/${r.id}${stage === "rate" ? "#rate" : ""}`}
                className="flex min-w-0 flex-1 items-center justify-between gap-3 p-3 active:bg-tile"
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">{title}</span>
                  {/* Which skis: one skier may ski classic in the morning and
                      skate in the afternoon (the owner's point). A job not
                      skied yet already names its pair in the title. */}
                  <span className="block truncate text-sm">
                    {TECHNIQUE_LABELS[r.technique]}
                    {!r.awaiting_ski && r.ski_name ? ` · ${r.ski_name}` : ""}
                  </span>
                  <span className="block text-sm text-muted">
                    {r.skier_name && <span className="font-medium text-ink">{r.skier_name} · </span>}
                    {r.awaiting_ski ? (
                      <>
                        Waxed <LocalTime iso={r.waxed_at ?? r.occurred_at} format="date" />
                      </>
                    ) : (
                      <LocalTime iso={r.occurred_at} />
                    )}
                  </span>
                </span>
                <span className={`shrink-0 text-sm ${stage === "rate" ? "font-semibold text-link" : "text-muted"}`}>{r.awaiting_ski ? "Not skied yet" : NEXT[stage]} →</span>
              </Link>
              {/* One tap, no opening the session: a coach marks a dozen pairs in a row. */}
              {offerDone && (
                <form action={markDone.bind(null, r.id, "list")} className="shrink-0">
                  <button
                    type="submit"
                    aria-label={`Mark ${r.event_name ?? r.venue_name ?? "this session"} done skiing`}
                    className="min-h-11 rounded-lg border border-accent px-3 text-sm font-semibold text-link active:bg-tile"
                  >
                    Done Skiing
                  </button>
                </form>
              )}
              <ConfirmDelete
                action={deleteSession.bind(null, r.id, "/plan")}
                label={r.event_name ?? r.venue_name ?? "this planned session"}
                icon
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
