import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { panel } from "@/components/fold";
import { createClient } from "@/lib/supabase/server";
import { loadOrganizations } from "@/lib/organizations/load";
import { readerTimeZone } from "@/lib/reader-zone";
import { dayIn } from "@/lib/venues/today";
import { isPast } from "@/lib/trips/input";
import { TRIP_SELECT, TripLink, type TripRow } from "@/components/team-rows";
import { pageMain } from "@/components/ui";

export const metadata: Metadata = { title: "Trips and races · My Wax Planner" };

/** Trips and races, reached from the Team tab: coming up first, past ones folded. */
export default function TripsPage({ searchParams }: PageProps<"/trips">) {
  return (
    <main className={pageMain}>
      <div>
        <BackLink fallback="/team" />
        <h1 className="text-2xl font-bold">Trips and races</h1>
        <p className="text-muted">A trip or race, its dates and venue, and the skiers on it.</p>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Trips searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Trips({ searchParams }: { searchParams: PageProps<"/trips">["searchParams"] }) {
  const q = await searchParams;
  const supabase = await createClient();
  const [trips, orgs, tz] = await Promise.all([
    supabase
      .from("trips")
      .select(TRIP_SELECT)
      .order("starts_on", { ascending: false }),
    loadOrganizations(supabase),
    readerTimeZone(),
  ]);
  // The screen is about this read: a failure is the error screen, never "no trips".
  if (trips.error) throw new Error(`Could not read your trips: ${trips.error.message}`);
  const active = orgs.filter((o) => !o.archived_at);
  const org = typeof q.org === "string" ? orgs.find((o) => o.id === q.org) : undefined;
  const today = dayIn(new Date(), tz);
  const rows = ((trips.data ?? []) as unknown as TripRow[]).filter((t) => !org || t.organization_id === org.id);
  // Coming up soonest first; past ones newest first.
  const coming = rows.filter((t) => !isPast(t, today)).reverse();
  const past = rows.filter((t) => isPast(t, today));
  const orgName = new Map(orgs.map((o) => [o.id, o.name]));

  return (
    <>
      {active.length > 0 && (
        <nav aria-label="Organization" className="flex gap-2 overflow-x-auto pb-1">
          {[{ id: "", name: "All" }, ...active].map((o) => {
            const on = (org?.id ?? "") === o.id;
            return (
              <Link
                key={o.id || "all"}
                href={o.id ? `/trips?org=${o.id}` : "/trips"}
                aria-current={on ? "true" : undefined}
                className={`inline-flex min-h-11 shrink-0 items-center rounded-lg border px-4 text-sm font-semibold ${on ? "border-accent bg-accent text-on-accent" : "border-line bg-surface active:bg-tile"}`}
              >
                {o.name}
              </Link>
            );
          })}
        </nav>
      )}
      <section aria-labelledby="coming" className="flex flex-col gap-2">
        <h2 id="coming" className="text-xl font-semibold">
          Coming up
        </h2>
        <ul className={panel}>
          {coming.map((t) => (
            <TripLink key={t.id} trip={t} org={t.organization_id ? orgName.get(t.organization_id) : undefined} />
          ))}
          {coming.length === 0 && <li className="px-4 py-3 text-sm text-muted">Nothing coming up{org ? ` for ${org.name}` : ""}.</li>}
          <li>
            <Link
              href={org ? `/trips/new?org=${org.id}` : "/trips/new"}
              className="flex min-h-14 items-center px-4 font-semibold text-link active:bg-tile"
            >
              + New trip or race
            </Link>
          </li>
        </ul>
      </section>
      {past.length > 0 && (
        <details className="group">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold">Past ({past.length})</summary>
          <ul className={`${panel} mt-2`}>
            {past.map((t) => (
              <TripLink key={t.id} trip={t} org={t.organization_id ? orgName.get(t.organization_id) : undefined} />
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
