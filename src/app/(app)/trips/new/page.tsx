import { Suspense } from "react";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { createClient } from "@/lib/supabase/server";
import { loadVenues } from "@/lib/venues/load";
import { loadOrganizations } from "@/lib/organizations/load";
import { readerTimeZone } from "@/lib/reader-zone";
import { dayIn } from "@/lib/venues/today";
import { TripForm } from "../trip-form";
import { createTrip } from "../actions";

export const metadata: Metadata = { title: "New trip or race · My Wax Planner" };

export default function NewTripPage({ searchParams }: PageProps<"/trips/new">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-4 py-6">
      <div>
        <BackLink fallback="/trips" />
        <h1 className="text-2xl font-bold">New trip or race</h1>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <NewTrip searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function NewTrip({ searchParams }: { searchParams: PageProps<"/trips/new">["searchParams"] }) {
  const q = await searchParams;
  const supabase = await createClient();
  const [venues, orgs, tz] = await Promise.all([loadVenues(supabase), loadOrganizations(supabase), readerTimeZone()]);
  const active = orgs.filter((o) => !o.archived_at);
  // Opened from an organization's trips: that organization already chosen.
  const org = typeof q.org === "string" && active.some((o) => o.id === q.org) ? q.org : null;
  return (
    <section className="rounded-2xl border border-line bg-surface p-4">
      <TripForm
        save={createTrip}
        submitLabel="Add"
        venues={venues}
        organizations={active}
        today={dayIn(new Date(), tz)}
        initial={org ? { name: "", kind: "trip", starts_on: dayIn(new Date(), tz), ends_on: null, venue_id: null, organization_id: org, notes: null } : undefined}
      />
    </section>
  );
}
