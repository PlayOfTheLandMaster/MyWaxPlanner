import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { panel } from "@/components/fold";
import { createClient } from "@/lib/supabase/server";
import { loadMemberships, loadOrganizations, type Organization } from "@/lib/organizations/load";
import { ORG_KIND_LABELS, type OrgKind } from "@/lib/organizations/vocab";

export const metadata: Metadata = { title: "Organizations · My Wax Planner" };

export default function OrganizationsPage({ searchParams }: PageProps<"/account/organizations">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-4 py-6">
      <div>
        <BackLink fallback="/account" />
        <h1 className="text-2xl font-bold">Organizations</h1>
        <p className="text-muted">Clubs, teams, shops and schools your skiers belong to.</p>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <List searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function List({ searchParams }: { searchParams: PageProps<"/account/organizations">["searchParams"] }) {
  const q = await searchParams;
  const supabase = await createClient();
  const [orgs, members] = await Promise.all([loadOrganizations(supabase), loadMemberships(supabase)]);
  const count = (id: string) => members.filter((m) => m.organization_id === id).length;
  const active = orgs.filter((o) => !o.archived_at);
  const archived = orgs.filter((o) => o.archived_at);

  return (
    <>
      {q.archived === "1" && (
        <p role="status" className="rounded-lg border border-accent bg-tile p-3 text-sm">
          <strong>Archived.</strong> It is under Archived below, with its skiers, trips and wax jobs kept.
        </p>
      )}
      <ul className={panel}>
        {active.map((o) => (
          <OrgRow key={o.id} org={o} skiers={count(o.id)} />
        ))}
        <li>
          <Link href="/account/organizations/new" className="flex min-h-14 items-center px-4 font-semibold text-link active:bg-tile">
            + New organization
          </Link>
        </li>
      </ul>
      {active.length === 0 && (
        <p className="text-sm text-muted">
          None yet. Add a club or team, then add its skiers, so you can bring the whole group onto a trip or race at once.
        </p>
      )}
      {archived.length > 0 && (
        <details className="group">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold">Archived ({archived.length})</summary>
          <ul className={`${panel} mt-2`}>
            {archived.map((o) => (
              <OrgRow key={o.id} org={o} skiers={count(o.id)} />
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

function OrgRow({ org, skiers }: { org: Organization; skiers: number }) {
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
