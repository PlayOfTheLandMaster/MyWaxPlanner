import { Suspense } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import QRCode from "qrcode";
import { BackLink } from "@/components/nav-trail";
import { SubmitButton } from "@/components/submit-button";
import { SkierAvatar } from "@/components/skier-avatar";
import { panel } from "@/components/fold";
import { FeedbackShare } from "@/components/session/feedback-share";
import { CopyAllLinks } from "@/components/session/copy-all-links";
import { createClient } from "@/lib/supabase/server";
import { loadSkierContext } from "@/lib/skiers/current";
import { loadOrganizations } from "@/lib/organizations/load";
import { readerTimeZone } from "@/lib/reader-zone";
import { loadTripFeedback } from "@/lib/feedback/load-day";
import { feedbackUrl, originFrom } from "@/lib/feedback/links";
import { RATING_WORDS } from "@/lib/history/vocab";
import { makeDayLinks } from "../../feedback-actions";
import { btn, pageMain } from "@/components/ui";

export const metadata: Metadata = { title: "Feedback · My Wax Planner" };

const chip = "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold active:bg-tile";

// A day's feedback links from a trip, in one go (Part 3, step 2): everyone on
// the trip that day, or one organization's skiers. A list with a link and a
// QR code per skier; nothing is sent by the app.
export default function TripFeedbackPage({ params, searchParams }: PageProps<"/trips/[id]/feedback">) {
  return (
    <main className={pageMain}>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Feedback params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Feedback({
  params,
  searchParams,
}: {
  params: PageProps<"/trips/[id]/feedback">["params"];
  searchParams: PageProps<"/trips/[id]/feedback">["searchParams"];
}) {
  const [{ id }, q] = await Promise.all([params, searchParams]);
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;
  const supabase = await createClient();
  const tz = await readerTimeZone();
  const [trip, who, orgs, f, h] = await Promise.all([
    supabase.from("trips").select("id, name").eq("id", id).maybeSingle(),
    loadSkierContext(),
    loadOrganizations(supabase),
    loadTripFeedback(supabase, id, one(q.day), one(q.org), tz),
    headers(),
  ]);
  if (trip.error && trip.error.code !== "22P02") throw new Error(`Could not read the trip: ${trip.error.message}`);
  if (!trip.data) notFound();
  const origin = originFrom(h);
  const skier = new Map(who.skiers.map((k) => [k.id, k]));
  const nameOf = (k: string) => skier.get(k)?.name ?? "A skier";
  const firstOf = (k: string) => nameOf(k).split(" ")[0];
  const orgChoices = orgs.filter((o) => f.orgIds.includes(o.id));
  const dayLabel = (d: string) =>
    new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(
      new Date(`${d}T12:00:00Z`),
    );
  const date = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: tz }).format(new Date(iso));
  const href = (day: string | null, org: string | null) => {
    const p = new URLSearchParams();
    if (day) p.set("day", day);
    if (org) p.set("org", org);
    return `/trips/${id}/feedback${p.size ? `?${p}` : ""}`;
  };
  const ready = f.rows.filter((r) => r.state === "ready").length;
  const made = Number(one(q.made));
  const qrs = new Map(
    await Promise.all(
      f.rows
        .filter((r) => r.state === "open" && r.token)
        .map(async (r) => {
          const url = feedbackUrl(origin, r.token!);
          const svg = await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
          return [r.sessionId, { url, qr: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` }] as const;
        }),
    ),
  );

  return (
    <>
      <BackLink fallback={`/trips/${id}`} className="-mb-3 inline-flex min-h-11 items-center self-start text-sm text-link underline" />
      <div>
        <h1 className="text-2xl font-bold">Skier feedback</h1>
        <p className="text-muted">{trip.data.name as string}</p>
      </div>

      {f.days.length === 0 ? (
        <p className="text-sm text-muted">This trip has no wax jobs yet. Record them first, then ask the skiers how they went.</p>
      ) : (
        <>
          <nav aria-label="Day" className="flex flex-wrap gap-2">
            {f.days.map((d) => (
              <Link
                key={d}
                href={href(d, f.org)}
                replace
                aria-current={d === f.day ? "page" : undefined}
                className={`${chip} ${d === f.day ? "border-accent bg-accent text-on-accent" : "border-line bg-surface"}`}
              >
                {dayLabel(d)}
              </Link>
            ))}
          </nav>
          {orgChoices.length > 0 && (
            <nav aria-label="Whose skiers" className="flex flex-wrap gap-2">
              {[{ id: null as string | null, name: "Everyone" }, ...orgChoices].map((o) => (
                <Link
                  key={o.id ?? "all"}
                  href={href(f.day, o.id)}
                  replace
                  aria-current={o.id === f.org ? "page" : undefined}
                  className={`${chip} ${o.id === f.org ? "border-accent bg-accent text-on-accent" : "border-line bg-surface"}`}
                >
                  {o.name}
                </Link>
              ))}
            </nav>
          )}

          {Number.isInteger(made) && q.made !== undefined && (
            <p role="status" className="rounded-lg border border-accent bg-tile p-3 text-sm">
              {made === 0 ? "No new links were needed." : `Made ${made} ${made === 1 ? "link" : "links"}. Send each one to its skier.`}
            </p>
          )}

          {ready > 0 && f.day && (
            <form action={makeDayLinks.bind(null, id, f.day, f.org)} className="flex flex-col gap-1">
              <SubmitButton
                pendingLabel="Making links…"
                className={btn}
              >
                Make links for {ready} {ready === 1 ? "skier" : "skiers"}
              </SubmitButton>
              <p className="text-sm text-muted">One link per skier, for their own wax job. Each works once, for 14 days.</p>
            </form>
          )}

          {qrs.size > 1 && (
            <CopyAllLinks links={f.rows.filter((r) => qrs.has(r.sessionId)).map((r) => ({ name: nameOf(r.skierId), url: qrs.get(r.sessionId)!.url }))} />
          )}

          <ul className={panel}>
            {f.rows.map((r) => {
              const k = skier.get(r.skierId);
              const open = qrs.get(r.sessionId);
              return (
                <li key={r.sessionId} className="flex flex-col gap-2 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <SkierAvatar name="" photo={k?.photo_url ?? null} size="sm" />
                    <Link href={`/session/${r.sessionId}`} className="min-w-0 flex-1 truncate font-semibold">
                      {nameOf(r.skierId)}
                    </Link>
                  </div>
                  {r.state === "answered" && r.answer && (
                    <p className="text-sm">
                      Answered: Glide {r.answer.glide} {RATING_WORDS[r.answer.glide]}
                      {r.answer.grip !== null && ` · Grip ${r.answer.grip} ${RATING_WORDS[r.answer.grip]}`}
                      {r.answer.comment && <span className="block whitespace-pre-line text-muted">“{r.answer.comment}”</span>}
                    </p>
                  )}
                  {r.state === "open" && open && (
                    <>
                      <p className="text-sm text-muted">Link open until {date(r.expiresAt!)}.</p>
                      <FeedbackShare url={open.url} firstName={firstOf(r.skierId)} qr={open.qr} />
                    </>
                  )}
                  {r.state === "ready" && <p className="text-sm text-muted">No link yet.</p>}
                  {r.state === "no-consent" && (
                    <p className="text-sm text-muted">
                      Not asked: tick “May be asked for feedback” on{" "}
                      <Link href={`/account/skiers/${r.skierId}`} className="text-link underline">
                        their page
                      </Link>{" "}
                      first.
                    </p>
                  )}
                </li>
              );
            })}
            {f.rows.length === 0 && (
              <li className="px-4 py-3 text-sm text-muted">
                No wax jobs of your skiers that day{f.org ? " in this organization" : ""}. Your own skis are never asked about.
              </li>
            )}
          </ul>
        </>
      )}
    </>
  );
}
