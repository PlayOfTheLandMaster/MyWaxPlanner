import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SubmitButton } from "@/components/submit-button";
import { createClient } from "@/lib/supabase/server";
import { loadMemberships, loadOrganization } from "@/lib/organizations/load";
import { deletionSummary } from "@/lib/organizations/deletion";
import { deleteOrganization } from "../../actions";
import { btnSecondaryLink, pageMain } from "@/components/ui";

export const metadata: Metadata = { title: "Delete organization · My Wax Planner" };

// The second step of deleting an organization: what goes and what stays, with
// this one's own numbers. Only an archived one, by the database's rule too.
export default function DeleteOrganizationPage({ params }: PageProps<"/account/organizations/[id]/delete">) {
  return (
    <main className={pageMain}>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Confirm params={params} />
      </Suspense>
    </main>
  );
}

async function Confirm({ params }: { params: PageProps<"/account/organizations/[id]/delete">["params"] }) {
  const { id } = await params;
  const supabase = await createClient();
  const org = await loadOrganization(supabase, id);
  if (!org) notFound();
  const [members, staff, trips, labels, paying] = await Promise.all([
    loadMemberships(supabase, id),
    supabase.from("organization_staff").select("id", { count: "exact", head: true }).eq("organization_id", id),
    supabase.from("trips").select("id", { count: "exact", head: true }).eq("organization_id", id),
    supabase.from("ski_labels").select("code", { count: "exact", head: true }).eq("organization_id", id),
    supabase.rpc("plan_needs_organization"),
  ]);
  // A failed count must not read as "none": this screen is what the person decides on.
  if (staff.error || trips.error || labels.error || paying.error) throw new Error("Could not read what this organization holds.");
  const { lost, kept } = deletionSummary({
    skiers: members.length,
    staff: staff.count ?? 0,
    trips: trips.count ?? 0,
    labels: labels.count ?? 0,
    contact: Boolean(org.contact_name || org.contact_email || org.contact_phone),
    notes: Boolean(org.notes),
    logo: Boolean(org.logo_path),
  });
  const here = `/account/organizations/${id}`;

  return (
    <>
      <div>
        <Link href={here} className="inline-flex min-h-11 items-center text-sm text-link underline">
          ← Organization
        </Link>
        <h1 className="text-2xl font-bold">Delete {org.name}?</h1>
      </div>
      {org.archived_at && paying.data === true ? (
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-line bg-surface p-4">
          <p>Your plan is for a club or shop, and it renews each year. Cancel the plan first, so you are not charged for an organization you no longer have.</p>
          <Link href="/account/plan" className={btnSecondaryLink}>
            Your plan
          </Link>
        </div>
      ) : org.archived_at ? (
        <>
          <Card title="Deleted for good" lines={lost} />
          <Card title="Kept" lines={kept} />
          <form action={deleteOrganization.bind(null, id)} className="flex flex-col gap-3">
            <SubmitButton
              pendingLabel="Deleting…"
              className="min-h-14 w-full rounded-xl bg-danger px-4 text-lg font-bold text-on-accent active:opacity-70 disabled:opacity-60"
            >
              Delete this organization
            </SubmitButton>
            <Link href={here} className={btnSecondaryLink}>
              Keep it
            </Link>
          </form>
        </>
      ) : (
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-line bg-surface p-4">
          <p>Only an archived organization can be deleted. Archive it first, at the foot of its page.</p>
          <Link href={here} className={btnSecondaryLink}>
            Back to {org.name}
          </Link>
        </div>
      )}
    </>
  );
}

function Card({ title, lines }: { title: string; lines: string[] }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-4">
      <h2>{title}</h2>
      <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </section>
  );
}
