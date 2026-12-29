import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { SkierGrid } from "@/components/grid/skier-grid";
import { createClient } from "@/lib/supabase/server";
import { loadSkierContext } from "@/lib/skiers/current";
import { loadMemberships, loadOrganization } from "@/lib/organizations/load";
import { groupLabels } from "@/lib/organizations/vocab";
import { PlanNote } from "@/components/plan-notice";
import { pageMain } from "@/components/ui";
import { loadSay } from "@/lib/shop/load";

export const metadata: Metadata = { title: "Add skiers · My Wax Planner" };

// Wide on purpose: the grid has nine columns and an iPad held sideways shows most of them.
export default function AddSkiersPage({ params }: PageProps<"/account/organizations/[id]/add">) {
  return (
    <main className={pageMain}>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <AddSkiers params={params} />
      </Suspense>
    </main>
  );
}

async function AddSkiers({ params }: { params: PageProps<"/account/organizations/[id]/add">["params"] }) {
  const { id } = await params;
  const supabase = await createClient();
  const [org, members, who] = await Promise.all([loadOrganization(supabase, id), loadMemberships(supabase, id), loadSkierContext()]);
  if (!org) notFound();
  const say = await loadSay();
  const here = `/account/organizations/${id}`;
  return (
    <>
      <div>
        <BackLink fallback={here} />
        <h1 className="text-2xl font-bold">{say("Add skiers")} to {org.name}</h1>
      </div>
      <PlanNote kind="skiers" />
      <SkierGrid
        organizationId={id}
        organizationName={org.name}
        existingNames={who.skiers.map((k) => k.name)}
        groups={groupLabels(members)}
        doneHref={here}
      />
    </>
  );
}
