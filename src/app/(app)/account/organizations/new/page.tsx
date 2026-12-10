import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { OrgForm } from "../org-form";
import { createOrganization } from "../actions";

export const metadata: Metadata = { title: "New organization · My Wax Planner" };

export default function NewOrganizationPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-4 py-6">
      <div>
        <BackLink fallback="/account/organizations" />
        <h1 className="text-2xl font-bold">New organization</h1>
      </div>
      <section className="rounded-2xl border border-line bg-surface p-4">
        <OrgForm save={createOrganization} submitLabel="Add organization" />
      </section>
      <p className="text-sm text-muted">Next you can add its skiers.</p>
    </main>
  );
}
