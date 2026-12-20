import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { loadSkierContext } from "@/lib/skiers/current";
import { loadInsightSessions } from "@/lib/history/insights-load";
import { ENOUGH, bestByBand, holdUp, kickFelt, lasted, paceOnWax, rated, spreads, usage, type Zone } from "@/lib/history/insights";
import { formatPace, paceInput } from "@/lib/history/pace";
import { FilteredRanges, FilteredSpread } from "@/components/history/rating-filter";
import {
  ENOUGH_POINTS,
  forecastCheck,
  kickMisses,
  paceByGlide,
  seasonDays,
  skatePairs,
  skinOrWax,
  topVenues,
  waxRanges,
} from "@/lib/history/insight-charts";
import {
  Finding,
  ForecastChart,
  InsightFold,
  Intro,
  KICK_KEY,
  Key,
  KickChart,
  PaceGlideChart,
  SeasonChart,
  SkatePairsChart,
  SkinOrWaxChart,
  venueColour,
} from "@/components/history/insight-charts";
import { forecastFinding, kickFinding, paceFinding, pairsFinding, rangeFinding, seasonFinding, skinFinding } from "@/lib/history/insight-findings";
import { RATING_WORDS } from "@/lib/history/vocab";
import { temp } from "@/lib/history/share";
import { BackLink } from "@/components/nav-trail";
import { SkierBanner } from "@/components/skier-banner";
import { pageMain } from "@/components/ui";

export const metadata: Metadata = { title: "Insights · My Wax Planner" };

// What the history says about each wax, for the skier picked on Today.
// Charts are plain SVG and HTML, no chart library. Every chart and list is a
// fold, closed until tapped (the owner's call, 19 December 2026); the charts
// that read the air and the forecast sit beside the lists on the same topic.
export default function InsightsPage({ searchParams }: PageProps<"/history/insights">) {
  return (
    <main className={pageMain}>
      <BackLink fallback="/history" fallbackLabel="History" className="inline-flex min-h-11 items-center self-start text-sm text-link underline" />
      <h1 className="text-2xl font-bold">Insights</h1>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Insights searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Insights({ searchParams }: { searchParams: PageProps<"/history/insights">["searchParams"] }) {
  const p = await searchParams;
  const supabase = await createClient();
  const who = await loadSkierContext();
  const skier = who.skiers.length > 0 ? who.key : undefined;
  const sessions = await loadInsightSessions(supabase, skier);

  const hasClassic = sessions.some((s) => s.technique === "classic" && s.waxes.some((w) => w.zone === "grip"));
  const zone: Zone = p.zone === "grip" && hasClassic ? "grip" : "glide";
  const word = zone === "glide" ? "glide" : "grip";
  const ratedCount = rated(sessions, zone).length;
  const spread = spreads(sessions, zone);
  const best = bestByBand(sessions, zone);
  const used = usage(sessions, zone);
  const held = holdUp(sessions, zone);
  const lasting = lasted(sessions, zone);
  const paces = paceOnWax(sessions, zone);
  const kicks = zone === "grip" ? kickFelt(sessions) : [];
  const venues = topVenues(sessions);
  const days = seasonDays(sessions);
  const ranges = waxRanges(sessions, zone).filter((w) => w.points.length > 0);
  const rangePoints = ranges.reduce((n, w) => n + w.points.length, 0);
  const pairs = zone === "glide" ? skatePairs(sessions) : [];
  const kickDays = zone === "grip" ? kickMisses(sessions) : [];
  const skin = zone === "grip" ? skinOrWax(sessions) : null;
  const forecast = forecastCheck(sessions);
  const paceGlide = zone === "glide" ? paceByGlide(sessions) : { points: [], byRating: [] };
  const venueKey = venues.map((v) => ({ label: v, color: venueColour(venues, v) }));

  return (
    <div className="flex flex-col gap-6">
      <SkierBanner />
      {hasClassic && (
        <nav aria-label="Zone" className="flex gap-1 rounded-xl bg-tile p-1">
          {(["glide", "grip"] as const).map((z) => (
            <Link
              key={z}
              href={z === "glide" ? "/history/insights" : "/history/insights?zone=grip"}
              aria-current={zone === z ? "page" : undefined}
              className={`flex min-h-11 flex-1 items-center justify-center rounded-lg text-sm ${zone === z ? "bg-surface font-semibold shadow-sm" : "text-muted"}`}
            >
              {z === "glide" ? "Glide wax" : "Grip wax"}
            </Link>
          ))}
        </nav>
      )}

      {days.length >= ENOUGH_POINTS && (
        <InsightFold id="season-h" title="The season at a glance">
          <Intro>One dot per day skied, at the air temperature on the day. Summers are cut out.</Intro>
          {venues.length > 1 && <Key items={venueKey} />}
          <SeasonChart days={days} venues={venues} />
          <Finding>{seasonFinding(days, venues)}</Finding>
        </InsightFold>
      )}

      {ratedCount < ENOUGH ? (
        <p className="rounded-xl border border-line bg-surface p-4 text-muted">
          The charts need {ENOUGH} sessions rated for {word} with a snow temperature; you have {ratedCount}.{" "}
          {ENOUGH - ratedCount === 1 ? "One more" : `${ENOUGH - ratedCount} more`} and they appear here.
        </p>
      ) : (
        <>
          <InsightFold id="spread-h" title="How each wax rated, by snow temperature">
            <Intro>One dot per freshly waxed session, showing its {word} rating, 1 to 5. Tap a rating to see only those sessions.</Intro>
            <FilteredSpread spread={spread} zone={zone} />
            <details className="rounded-xl border border-line bg-surface">
              <summary className="flex min-h-11 cursor-pointer items-center px-4 text-sm font-medium">Show as a table</summary>
              <table className="mx-4 mb-4 w-[calc(100%-2rem)] text-sm">
                <thead>
                  <tr className="text-left text-muted">
                    <th className="py-1 font-normal">Wax</th>
                    <th className="py-1 font-normal">Snow</th>
                    <th className="py-1 text-right font-normal">Rating</th>
                  </tr>
                </thead>
                <tbody>
                  {spread.flatMap((w) =>
                    w.points.map((pt) => (
                      <tr key={`${w.name}-${pt.session}`} className="border-t border-line">
                        <td className="py-1 pr-2">{w.name}</td>
                        <td className="py-1 pr-2 whitespace-nowrap">{temp(pt.temp)}</td>
                        <td className="py-1 text-right">{pt.rating}/5</td>
                      </tr>
                    )),
                  )}
                </tbody>
              </table>
            </details>
          </InsightFold>

          {rangePoints >= ENOUGH_POINTS && (
            <InsightFold id="range-h" title={`Where each ${word} wax really works`}>
              <Intro>
                Each row is a {word} wax. The pale bar is the air range printed on it; the dots are the freshly waxed days it was used, placed at the
                air temperature on the day and coloured by the {word} rating. Tap a rating to see only those days.
              </Intro>
              <FilteredRanges waxes={ranges} zone={zone} />
              <Finding>{rangeFinding(ranges, word)}</Finding>
            </InsightFold>
          )}

          <InsightFold id="best-h" title={`Your best ${word} wax for each snow temperature`}>
            <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface">
              {best.map((b) => (
                <li key={b.band.key} className="flex items-baseline justify-between gap-3 p-3">
                  <span className="shrink-0 text-sm text-muted">{b.band.label}</span>
                  {b.name ? (
                    <span className="min-w-0 text-right">
                      <span className="font-semibold">{b.name}</span>
                      <span className="block text-sm text-muted">
                        {RATING_WORDS[Math.round(b.average)]} ({b.average}/5) · {b.sessions} {b.sessions === 1 ? "session" : "sessions"}
                      </span>
                    </span>
                  ) : (
                    <span className="text-sm text-muted">No rated sessions yet</span>
                  )}
                </li>
              ))}
            </ul>
          </InsightFold>
        </>
      )}

      {pairs.length >= 2 && (
        <InsightFold id="pairs-h" title="Which skate pair to take">
          <Intro>Glide rating against the air temperature, for each skate pair. The lines join each pair&apos;s average in 3-degree bands.</Intro>
          <Key items={pairs.map((p, i) => ({ label: p.ski, color: `var(--series-${i + 1})` }))} />
          <SkatePairsChart pairs={pairs} />
          <Finding>{pairsFinding(pairs)}</Finding>
        </InsightFold>
      )}

      {skin && (
        <InsightFold id="skin-h" title="Skin or wax for classic">
          <Intro>The average grip rating on each kind of classic pair, by the air temperature, with the number of days it rests on.</Intro>
          <Key
            items={[
              { label: "Waxable pair", color: "var(--series-1)" },
              { label: "Skin pair", color: "var(--series-3)" },
            ]}
          />
          <SkinOrWaxChart rows={skin} />
          <Finding>{skinFinding(skin)}</Finding>
        </InsightFold>
      )}

      {held.length > 0 && (
        // Days skied on one wax job without re-waxing (Skied on this wax again
        // today). Kept apart from the charts above, which are freshly waxed days.
        <InsightFold id="held-h" title="How each wax held up over the days">
          <Intro>The average {word} rating on each day skied on one wax job without re-waxing. Day 1 is the wax job itself.</Intro>
          <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface">
            {held.map((h) => (
              <li key={h.name} className="flex flex-col gap-1 p-3">
                <span className="font-semibold">{h.name}</span>
                <span className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  {h.days.map((d) => (
                    <span key={d.day}>
                      Day {d.day}: <span className="font-medium">{d.average}/5</span>
                      {d.sessions > 1 && <span className="text-muted"> ({d.sessions})</span>}
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </InsightFold>
      )}

      {lasting.length > 0 && (
        // The rating card's Lasted row (the workflow review, item 17).
        <InsightFold id="lasted-h" title="How long each wax lasted">
          <Intro>The average Lasted score, 1 to 5, from the rating after skiing.</Intro>
          <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface">
            {lasting.map((l) => (
              <li key={l.name} className="flex items-baseline justify-between gap-3 p-3">
                <span className="min-w-0 font-semibold">{l.name}</span>
                <span className="shrink-0 text-right text-sm">
                  <span className="font-medium">{l.average}/5</span>
                  <span className="text-muted">
                    {" "}
                    · {l.sessions} {l.sessions === 1 ? "session" : "sessions"}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </InsightFold>
      )}

      {paces.length > 0 && (
        // The skier's own moving pace from Strava (the owner's request, 12 December 2026).
        <InsightFold id="pace-h" title="Pace on each wax">
          <Intro>The average moving pace, as entered from Strava, on freshly waxed days; fastest first. Pace also depends on the course and how hard you
              skied, so compare days that were alike.</Intro>
          <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface">
            {paces.map((p) => (
              <li key={p.name} className="flex items-baseline justify-between gap-3 p-3">
                <span className="min-w-0 font-semibold">{p.name}</span>
                <span className="shrink-0 text-right text-sm">
                  <span className="font-medium">{formatPace(p.average)}</span>
                  <span className="block text-muted">
                    {p.sessions > 1 ? `fastest ${paceInput(p.fastest, "min_km")} /km · ` : ""}
                    {p.sessions} {p.sessions === 1 ? "session" : "sessions"}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </InsightFold>
      )}

      {paceGlide.points.length >= ENOUGH_POINTS && paceGlide.byRating.length >= 2 && (
        <InsightFold id="stopwatch-h" title="Does the glide rating match the stopwatch?">
          <Intro>Skate days only: the moving pace entered from Strava against the glide rating given afterwards. Faster is higher; the line joins the average pace for each rating.</Intro>
          <PaceGlideChart data={paceGlide} />
          <Finding>{paceFinding(paceGlide)}</Finding>
        </InsightFold>
      )}

      {kicks.length > 0 && (
        // Kick feel, which the grip suggestions now weigh (the workflow review, item 18).
        <InsightFold id="kick-h" title="How the kick felt">
          <Intro>How many times each grip wax held well, slipped or iced. The suggestions mark down one that slipped or iced in similar snow.</Intro>
          <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface">
            {kicks.map((k) => (
              <li key={k.name} className="flex flex-col gap-1 p-3">
                <span className="font-semibold">{k.name}</span>
                <span className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  <span>
                    Good: <span className="font-medium">{k.good}</span>
                  </span>
                  <span>
                    Slipped: <span className="font-medium">{k.slipping}</span>
                  </span>
                  <span>
                    Iced: <span className="font-medium">{k.icing}</span>
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </InsightFold>
      )}

      {kickDays.length >= ENOUGH_POINTS && (
        <InsightFold id="kickwhy-h" title="Why the kick slipped or iced">
          <Intro>Each dot is a freshly waxed classic day: how far the air was from the grip wax&apos;s printed range. The middle line is inside the range.</Intro>
          <Key items={KICK_KEY.map((k) => ({ label: k.label, color: k.color }))} />
          <KickChart misses={kickDays} />
          <Finding>{kickFinding(kickDays)}</Finding>
        </InsightFold>
      )}

      {forecast.points.length >= ENOUGH_POINTS && (
        <InsightFold id="forecast-h" title="How far off the forecast was">
          <Intro>
            The forecast air temperature, when the wax was chosen, against the one on the day. On the dashed line the forecast was exactly right; the
            shaded strip is within 2 °C.
          </Intro>
          {venues.length > 1 && <Key items={venueKey} />}
          <ForecastChart check={forecast} venues={venues} />
          <Finding>{forecastFinding(forecast)}</Finding>
        </InsightFold>
      )}

      {used.length > 0 && (
        <InsightFold id="used-h" title={`${zone === "glide" ? "Glide" : "Grip"} waxes you use most`}>
          <ul className="flex flex-col gap-2">
            {used.map((u) => (
              <li key={u.name} className="flex flex-col gap-1">
                <span className="flex justify-between gap-3 text-sm">
                  <span className="truncate">{u.name}</span>
                  <span className="shrink-0 text-muted tabular-nums">{u.sessions}</span>
                </span>
                <span aria-hidden className="block h-3 overflow-hidden rounded-full bg-tile">
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${(u.sessions / used[0].sessions) * 100}%` }} />
                </span>
              </li>
            ))}
          </ul>
        </InsightFold>
      )}

      {sessions.length === 0 && (
        <p className="rounded-xl border border-line bg-surface p-4 text-muted">No finished sessions yet. Rate a few after skiing and this page fills in.</p>
      )}
    </div>
  );
}
