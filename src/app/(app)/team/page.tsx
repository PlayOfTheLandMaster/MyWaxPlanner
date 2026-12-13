import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { panel } from "@/components/fold";
import { OrgRow, TRIP_SELECT, TripLink, type TripRow } from "@/components/team-rows";
import { createClient } from "@/lib/supabase/server";
import { loadMemberships, loadOrganizations } from "@/lib/organizations/load";
import { readerTimeZone } from "@/lib/reader-zone";
import { dayIn } from "@/lib/venues/today";
import { isPast } from "@/lib/trips/input";
import { pageMain } from "@/components/ui";

export const metadata: Metadata = { title: "Team · My Wax Planner" };

// Trips shown here before "All trips and races".
const SOON = 5;

/**
 * The Team tab (the UX plan's layout 3, the owner's answer 4 B): trips and
 * races, and the organizations their skiers come from, in one place. They
 * were under Sessions and Account → Settings.
 */
export default function TeamPage() {
  return (
    <main className={pageMain}>
      <BackLink fallback="/" fallbackLabel="Today" className="-mb-3 inline-flex min-h-11 items-center self-start text-sm text-link underline" />
      <div>
        <h1 className="text-2xl font-bold">Team</h1>
        <p className="text-muted">Trips and races, and the clubs, teams and shops your skiers are in.</p>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Team />
      </Suspense>
    </main>
  );
}

async function Team() {
  const supabase = await createClient();
  const [trips, orgs, members, tz] = await Promise.all([
    supabase.from("trips").select(TRIP_SELECT).order("starts_on", { ascending: true }),
    loadOrganizations(supabase),
    loadMemberships(supabase),
    readerTimeZone(),
  ]);
  // The screen is about these reads: a failure is the error screen, never "none yet".
  if (trips.error) throw new Error(`Could not read your trips: ${trips.error.message}`);
  const today = dayIn(new Date(), tz);
  const all = (trips.data ?? []) as unknown as TripRow[];
  const coming = all.filter((t) => !isPast(t, today));
  const orgName = new Map(orgs.map((o) => [o.id, o.name]));
  const active = orgs.filter((o) => !o.archived_at);
  const archived = orgs.length - active.length;
  const count = (id: string) => members.filter((m) => m.organization_id === id).length;

  return (
    <>
      <section aria-labelledby="trips-h" className="flex flex-col gap-2">
        <h2 id="trips-h" className="text-xl font-semibold">
          Trips and races
        </h2>
        <ul className={panel}>
          {coming.slice(0, SOON).map((t) => (
            <TripLink key={t.id} trip={t} org={t.organization_id ? orgName.get(t.organization_id) : undefined} />
          ))}
          {coming.length === 0 && <li className="px-4 py-3 text-sm text-muted">Nothing coming up.</li>}
          <li>
            <Link href="/trips/new" className="flex min-h-14 items-center px-4 font-semibold text-link active:bg-tile">
              + New trip or race
            </Link>
          </li>
          {all.length > 0 && (
            <li>
              <Link href="/trips" className="flex min-h-14 items-center px-4 font-semibold text-link active:bg-tile">
                All trips and races ({all.length})
              </Link>
            </li>
          )}
        </ul>
      </section>

      <section aria-labelledby="orgs-h" className="flex flex-col gap-2">
        <h2 id="orgs-h" className="text-xl font-semibold">
          Organizations
        </h2>
        <ul className={panel}>
          {active.map((o) => (
            <OrgRow key={o.id} org={o} skiers={count(o.id)} />
          ))}
          <li>
            <Link href="/account/organizations/new" className="flex min-h-14 items-center px-4 font-semibold text-link active:bg-tile">
              + New organization
            </Link>
          </li>
          {archived > 0 && (
            <li>
              <Link href="/account/organizations" className="flex min-h-14 items-center px-4 font-semibold text-link active:bg-tile">
                Archived ({archived})
              </Link>
            </li>
          )}
        </ul>
        {active.length === 0 && (
          <p className="text-sm text-muted">
            Add a club or team, then its skiers, so the whole group can go onto a trip or race at once.
          </p>
        )}
      </section>
    </>
  );
}
