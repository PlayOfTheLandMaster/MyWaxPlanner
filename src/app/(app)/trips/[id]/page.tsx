import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { SubmitButton } from "@/components/submit-button";
import { ConfirmDelete } from "@/components/confirm-delete";
import { SkierAvatar } from "@/components/skier-avatar";
import { panel } from "@/components/fold";
import { createClient } from "@/lib/supabase/server";
import { loadSkierContext } from "@/lib/skiers/current";
import { loadVenues } from "@/lib/venues/load";
import { loadMemberships, loadOrganizations } from "@/lib/organizations/load";
import { groupLabels, inGroup } from "@/lib/organizations/vocab";
import { readerTimeZone } from "@/lib/reader-zone";
import { dayIn } from "@/lib/venues/today";
import { TRIP_KIND_LABELS, tripDates, type TripKind } from "@/lib/trips/input";
import { TECHNIQUE_LABELS } from "@/lib/skis/input";
import { TripForm, type TripInitial } from "../trip-form";
import { addFromOrganization, addTripSkiers, deleteTrip, removeTripSkier, updateTrip } from "../actions";
import { pageMain } from "@/components/ui";

export const metadata: Metadata = { title: "Trip · My Wax Planner" };

const field = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";
const primary = "min-h-11 rounded-lg bg-accent px-4 font-semibold text-on-accent active:opacity-70 disabled:opacity-60";

export default function TripPage({ params, searchParams }: PageProps<"/trips/[id]">) {
  return (
    <main className={pageMain}>
      <BackLink fallback="/team" className="-mb-3 inline-flex min-h-11 items-center self-start text-sm text-link underline" />
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Trip params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Trip({ params, searchParams }: { params: PageProps<"/trips/[id]">["params"]; searchParams: PageProps<"/trips/[id]">["searchParams"] }) {
  const [{ id }, q] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const [trip, onTrip, jobs, who, orgs, memberships, venues, tz] = await Promise.all([
    supabase.from("trips").select("id, name, kind, starts_on, ends_on, venue_id, organization_id, notes").eq("id", id).maybeSingle(),
    supabase.from("trip_skiers").select("skier_id").eq("trip_id", id),
    supabase.from("wax_sessions").select("id, occurred_at, technique, skier_id, waxed_by").eq("trip_id", id).order("occurred_at"),
    loadSkierContext(),
    loadOrganizations(supabase),
    loadMemberships(supabase),
    loadVenues(supabase),
    readerTimeZone(),
  ]);
  if (trip.error && trip.error.code !== "22P02") throw new Error(`Could not read the trip: ${trip.error.message}`);
  if (!trip.data) notFound();
  if (onTrip.error) throw new Error(`Could not read who is on the trip: ${onTrip.error.message}`);
  const t = trip.data as TripInitial & { id: string };
  const venue = venues.find((v) => v.id === t.venue_id);
  const org = orgs.find((o) => o.id === t.organization_id);
  const ids = new Set((onTrip.data ?? []).map((r) => r.skier_id as string));
  const on = who.skiers.filter((k) => ids.has(k.id));
  const off = who.skiers.filter((k) => !ids.has(k.id));
  const added = Number(q.added);

  // "Add from an organization": every organization, the trip's own first, each
  // as everyone and then one choice per group (the owner's request).
  const activeOrgs = orgs.filter((o) => !o.archived_at);
  const sources = [...activeOrgs.filter((o) => o.id === org?.id), ...activeOrgs.filter((o) => o.id !== org?.id)]
    .map((o) => {
      const members = memberships.filter((m) => m.organization_id === o.id);
      return { org: o, members, groups: groupLabels(members) };
    })
    .filter((s) => s.members.length > 0);
  const nameOf = new Map(who.skiers.map((k) => [k.id, k.name]));

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold">{t.name}</h1>
        <p className="text-muted">
          {[TRIP_KIND_LABELS[t.kind as TripKind] ?? "Trip", tripDates(t.starts_on, t.ends_on), venue?.name, org?.name].filter(Boolean).join(" · ")}
        </p>
        {t.notes && <p className="mt-1 whitespace-pre-wrap text-sm">{t.notes}</p>}
      </div>

      {/* Under the name: as "Details" at the foot of the page it was not found (the owner, 22 December 2026). */}
      <details className="rounded-2xl border border-line bg-surface">
        <summary className="flex min-h-14 cursor-pointer items-center px-4 font-semibold text-link active:bg-tile">Edit this {t.kind === "race" ? "race" : "trip"}</summary>
        <div className="px-4 pb-4">
          <TripForm
            save={updateTrip.bind(null, id)}
            initial={t}
            submitLabel="Save"
            venues={venues}
            organizations={orgs.filter((o) => !o.archived_at || o.id === t.organization_id)}
            today={dayIn(new Date(), tz)}
          />
        </div>
      </details>

      {q.saved === "new" && (
        <p role="status" className="rounded-lg border border-accent bg-tile p-3 text-sm">
          <strong>{TRIP_KIND_LABELS[t.kind as TripKind] ?? "Trip"} added.</strong> Now add its skiers.
        </p>
      )}
      {Number.isInteger(added) && q.added !== undefined && (
        <p role="status" className="rounded-lg border border-accent bg-tile p-3 text-sm">
          {added === 0 ? "Nobody new to add: they were all on it already, or nobody was ticked." : `Added ${added} ${added === 1 ? "skier" : "skiers"}.`}
        </p>
      )}

      <section aria-labelledby="on-trip" className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="on-trip" className="text-xl font-semibold">
            Skiers
          </h2>
          <span className="text-sm text-muted">
            {on.length} {on.length === 1 ? "skier" : "skiers"}
          </span>
        </div>
        <ul className={panel}>
          {on.map((k) => (
            <li key={k.id} className="flex min-h-14 items-center gap-3 px-4 py-2">
              <SkierAvatar name="" photo={k.photo_url ?? null} size="sm" />
              <Link href={`/account/skiers/${k.id}`} className="min-w-0 flex-1 truncate font-semibold">
                {k.name}
              </Link>
              <ConfirmDelete action={removeTripSkier.bind(null, id, k.id)} label={`${k.name} from this trip`} verb="Remove" />
            </li>
          ))}
          {on.length === 0 && <li className="px-4 py-3 text-sm text-muted">Nobody on it yet.</li>}
          {sources.length > 0 && (
            <li>
              <details open={q.saved === "new"} className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center px-4 font-semibold text-link before:hidden active:bg-tile">
                  + Add from an organization
                </summary>
                <form action={addFromOrganization.bind(null, id)} className="flex flex-col gap-2 px-4 pb-4">
                  <label className="flex flex-col gap-1 text-sm font-medium">
                    Who
                    <select name="from" className={field}>
                      {sources.map((s) => (
                        <optgroup key={s.org.id} label={s.org.name}>
                          <option value={s.org.id}>
                            Everyone in {s.org.name} ({s.members.length})
                          </option>
                          {s.groups.map((g) => (
                            <option key={g} value={`${s.org.id}::${g}`}>
                              {g} ({inGroup(s.members, g).length})
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </label>
                  <p className="text-sm text-muted">Anyone already on it stays as they are.</p>
                  <SubmitButton pendingLabel="Adding…" className={primary}>
                    Add them
                  </SubmitButton>
                </form>
              </details>
            </li>
          )}
          {off.length > 0 && (
            <li>
              <details open={q.saved === "new" && sources.length === 0} className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center px-4 font-semibold text-link before:hidden active:bg-tile">
                  + Add skiers one by one
                </summary>
                <form action={addTripSkiers.bind(null, id)} className="flex flex-col gap-3 px-4 pb-4">
                  <fieldset className="flex flex-col gap-2">
                    <legend className="mb-2 text-sm font-semibold">Tick everyone to add</legend>
                    {off.map((k) => (
                      <label
                        key={k.id}
                        className="flex min-h-11 items-center gap-3 rounded-lg border border-line px-3 has-[:checked]:border-accent has-[:checked]:bg-tile"
                      >
                        <input type="checkbox" name="skier" value={k.id} className="size-5" />
                        <SkierAvatar name="" photo={k.photo_url ?? null} size="sm" />
                        <span className="truncate">{k.name}</span>
                      </label>
                    ))}
                  </fieldset>
                  <SubmitButton pendingLabel="Adding…" className={primary}>
                    Add the ticked skiers
                  </SubmitButton>
                </form>
              </details>
            </li>
          )}
        </ul>
        {who.skiers.length === 0 && (
          <p className="text-sm text-muted">
            Add your skiers on{" "}
            <Link href="/account#skiers" className="text-link underline">
              Account
            </Link>{" "}
            first.
          </p>
        )}
      </section>

      {/* Filled by Quick entry's grid; the grid needs skiers on the trip. */}
      {(on.length > 0 || (jobs.data ?? []).length > 0) && (
        <section aria-labelledby="jobs" className="flex flex-col gap-2">
          <h2 id="jobs" className="text-xl font-semibold">
            Wax jobs
          </h2>
          <ul className={panel}>
            {(jobs.data ?? []).map((j) => (
              <li key={j.id as string}>
                <Link href={`/session/${j.id}`} className="flex min-h-14 items-center gap-3 px-4 py-2 active:bg-tile">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-semibold">{(j.skier_id && nameOf.get(j.skier_id as string)) || who.me}</span>
                    <span className="truncate text-sm text-muted">
                      {[
                        dayIn(new Date(j.occurred_at as string), tz),
                        TECHNIQUE_LABELS[j.technique as "classic"],
                        j.waxed_by ? `waxed by ${j.waxed_by as string}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                  <span aria-hidden className="text-xl text-muted">
                    ›
                  </span>
                </Link>
              </li>
            ))}
            {(jobs.data ?? []).some((j) => j.skier_id) && (
              <li>
                <Link href={`/trips/${id}/feedback`} className="flex min-h-14 flex-col justify-center px-4 py-2 active:bg-tile">
                  <span className="font-semibold text-link">Ask the skiers for feedback</span>
                  <span className="text-sm text-muted">Links for a whole day, for everyone or one organization</span>
                </Link>
              </li>
            )}
            {on.length > 0 && (
              <li>
                <Link href={`/trips/${id}/jobs/new`} className="flex min-h-14 flex-col justify-center px-4 py-2 active:bg-tile">
                  <span className="font-semibold text-link">+ Record wax jobs as a spreadsheet</span>
                  <span className="text-sm text-muted">A row for each skier on the trip, for one day</span>
                </Link>
              </li>
            )}
          </ul>
        </section>
      )}

      <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface px-4 py-2">
        <span className="text-sm text-muted">Deleting keeps its wax jobs.</span>
        <ConfirmDelete action={deleteTrip.bind(null, id)} label={t.name} />
      </div>
    </>
  );
}
