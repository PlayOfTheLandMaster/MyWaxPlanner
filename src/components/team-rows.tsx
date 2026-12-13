import Link from "next/link";
import type { Organization } from "@/lib/organizations/load";
import { ORG_KIND_LABELS, type OrgKind } from "@/lib/organizations/vocab";
import { TRIP_KIND_LABELS, tripDates, type TripKind } from "@/lib/trips/input";

// A trip's row and an organization's row: on their own lists and on the Team tab.

export const TRIP_SELECT = "id, name, kind, starts_on, ends_on, organization_id, venue:venues (name), skiers:trip_skiers (count)";

export type TripRow = {
  id: string;
  name: string;
  kind: string;
  starts_on: string;
  ends_on: string | null;
  organization_id: string | null;
  venue: { name: string } | null;
  skiers: { count: number }[];
};

export function TripLink({ trip, org }: { trip: TripRow; org?: string }) {
  const n = trip.skiers[0]?.count ?? 0;
  const line = [tripDates(trip.starts_on, trip.ends_on), trip.venue?.name, org, `${n} ${n === 1 ? "skier" : "skiers"}`].filter(Boolean).join(" · ");
  return (
    <li>
      <Link href={`/trips/${trip.id}`} className="flex min-h-14 items-center gap-3 px-4 py-2 active:bg-tile">
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-semibold">
            {trip.name}
            {trip.kind === "race" && (
              <span className="ml-2 rounded-full bg-tile px-2 py-0.5 align-middle text-xs font-semibold text-muted">
                {TRIP_KIND_LABELS[trip.kind as TripKind]}
              </span>
            )}
          </span>
          <span className="truncate text-sm text-muted">{line}</span>
        </span>
        <span aria-hidden className="text-xl text-muted">
          ›
        </span>
      </Link>
    </li>
  );
}

export function OrgRow({ org, skiers }: { org: Organization; skiers: number }) {
  const line = [ORG_KIND_LABELS[org.kind as OrgKind] ?? "Other", org.city, `${skiers} ${skiers === 1 ? "skier" : "skiers"}`].filter(Boolean).join(" · ");
  return (
    <li>
      <Link href={`/account/organizations/${org.id}`} className="flex min-h-14 items-center gap-3 px-4 py-2 active:bg-tile">
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-semibold">{org.name}</span>
          <span className="truncate text-sm text-muted">{line}</span>
        </span>
        <span aria-hidden className="text-xl text-muted">
          ›
        </span>
      </Link>
    </li>
  );
}
