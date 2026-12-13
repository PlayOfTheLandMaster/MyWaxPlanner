import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { WaxGrid } from "@/components/grid/wax-grid";
import { createClient } from "@/lib/supabase/server";
import { loadFormOptions } from "@/lib/history/load";
import { loadVenues } from "@/lib/venues/load";
import { readerTimeZone } from "@/lib/reader-zone";
import { dayIn } from "@/lib/venues/today";
import { waxerNames } from "@/lib/organizations/vocab";
import { defaultPair, startDay, tripDays, type Pair } from "@/lib/trips/wax-rows";
import { pageMain } from "@/components/ui";
import { loadWaxBoxes } from "@/lib/wax-box/boxes";

export const metadata: Metadata = { title: "Record wax jobs · My Wax Planner" };

export default function WaxJobsGridPage({ params }: PageProps<"/trips/[id]/jobs/new">) {
  return (
    <main className={pageMain}>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <WaxJobs params={params} />
      </Suspense>
    </main>
  );
}

async function WaxJobs({ params }: { params: PageProps<"/trips/[id]/jobs/new">["params"] }) {
  const { id } = await params;
  const supabase = await createClient();
  const [trip, onTrip, options, venues, tz, waxedBy, boxes] = await Promise.all([
    supabase.from("trips").select("id, name, starts_on, ends_on, venue_id, organization_id").eq("id", id).maybeSingle(),
    supabase.from("trip_skiers").select("skier:skiers (id, name, usual_technique)").eq("trip_id", id),
    loadFormOptions(supabase),
    loadVenues(supabase),
    readerTimeZone(),
    // Names typed before, offered as you type.
    supabase.from("wax_sessions").select("waxed_by").not("waxed_by", "is", null).order("created_at", { ascending: false }).limit(200),
    loadWaxBoxes(supabase),
  ]);
  if (trip.error && trip.error.code !== "22P02") throw new Error(`Could not read the trip: ${trip.error.message}`);
  if (!trip.data) notFound();
  if (onTrip.error) throw new Error(`Could not read who is on the trip: ${onTrip.error.message}`);
  const here = `/trips/${id}`;
  const days = tripDays(trip.data.starts_on as string, trip.data.ends_on as string | null);
  const pairs: Pair[] = options.skis.map((k) => ({
    id: k.id,
    // Pairs are labelled "Anna S.: Race classic" in the history's options; the grid's row already names the skier.
    name: k.name.includes(": ") ? k.name.slice(k.name.indexOf(": ") + 2) : k.name,
    technique: k.technique as "classic" | "skate",
    skier_id: k.skier_id,
    category: k.category,
  }));
  type S = { id: string; name: string; usual_technique: string | null };
  const skiers = (onTrip.data ?? [])
    .map((r) => r.skier as unknown as S | null)
    .filter((k): k is S => Boolean(k))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((k) => ({
      id: k.id,
      name: k.name,
      start: defaultPair(
        pairs.filter((p) => p.skier_id === k.id),
        k.usual_technique,
      ),
    }));
  // The trip's organization's staff first, then names typed before.
  const orgId = trip.data.organization_id as string | null;
  const staff = orgId ? ((await supabase.from("organization_staff").select("name").eq("organization_id", orgId).order("name")).data ?? []) : [];
  const waxers = waxerNames(
    staff.map((r) => r.name as string),
    (waxedBy.data ?? []).map((r) => r.waxed_by as string),
  );

  return (
    <>
      <div>
        <BackLink fallback={here} />
        <h1 className="text-2xl font-bold">Record wax jobs</h1>
        <p className="text-muted">{trip.data.name as string}</p>
      </div>
      {skiers.length === 0 ? (
        <p className="rounded-2xl border border-line bg-surface p-4">
          Nobody is on this trip yet.{" "}
          <Link href={here} className="text-link underline">
            Add its skiers
          </Link>{" "}
          first; the grid has a row for each.
        </p>
      ) : (
        <WaxGrid
          tripId={id}
          tripName={trip.data.name as string}
          boxes={boxes}
          days={days}
          startDay={startDay(days, dayIn(new Date(), tz))}
          venues={venues.filter((v) => !v.hidden || v.id === trip.data!.venue_id).map((v) => ({ id: v.id, name: v.name }))}
          venueId={(trip.data.venue_id as string | null) ?? null}
          skiers={skiers}
          pairs={pairs}
          glideWaxes={options.waxes.filter((w) => w.group === "glide").map((w) => ({ id: w.id, label: w.label }))}
          gripWaxes={options.waxes.filter((w) => w.group === "grip").map((w) => ({ id: w.id, label: w.label }))}
          waxers={waxers}
          doneHref={here}
        />
      )}
    </>
  );
}
