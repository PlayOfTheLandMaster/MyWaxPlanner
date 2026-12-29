import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { SkiGrid } from "@/components/grid/ski-grid";
import { createClient } from "@/lib/supabase/server";
import type { GridSkier } from "@/lib/skis/grid-rows";
import { loadMemberships, loadOrganization } from "@/lib/organizations/load";
import { PlanNote } from "@/components/plan-notice";
import { pageMain } from "@/components/ui";
import { loadSay } from "@/lib/shop/load";

export const metadata: Metadata = { title: "Add skis · My Wax Planner" };

// The skis grid (the UX plan's layout 3, part 3): a row per pair, for the organization's skiers.
export default function AddSkisPage({ params }: PageProps<"/account/organizations/[id]/skis">) {
  return (
    <main className={pageMain}>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <AddSkis params={params} />
      </Suspense>
    </main>
  );
}

async function AddSkis({ params }: { params: PageProps<"/account/organizations/[id]/skis">["params"] }) {
  const { id } = await params;
  const supabase = await createClient();
  const [org, members] = await Promise.all([loadOrganization(supabase, id), loadMemberships(supabase, id)]);
  if (!org) notFound();
  const say = await loadSay();
  const here = `/account/organizations/${id}`;
  const inOrg = members.map((m) => m.skier_id);
  // first_name and last_name let a pasted "Anna Smith" find "Anna S.".
  const { data, error } = inOrg.length
    ? await supabase.from("skiers").select("id, name, first_name, last_name").in("id", inOrg)
    : { data: [], error: null };
  if (error) throw new Error(`Could not read the organization's skiers: ${error.message}`);
  const skiers = ((data ?? []) as GridSkier[]).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <div>
        <BackLink fallback={here} />
        <h1 className="text-2xl font-bold">Add skis for {org.name}</h1>
      </div>
      <PlanNote kind="skis" />
      {skiers.length === 0 ? (
        <p className="text-sm">
          {org.name} {say("has no skiers yet.")}{" "}
          <Link href={`${here}/add`} className="text-link underline">
            {say("Add skiers first")}
          </Link>
          .
        </p>
      ) : (
        <SkiGrid organizationId={id} organizationName={org.name} skiers={skiers} doneHref={here} />
      )}
    </>
  );
}
