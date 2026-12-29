import { Suspense } from "react";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { OrgForm } from "../org-form";
import { createOrganization } from "../actions";
import { pageMain } from "@/components/ui";
import { loadShop } from "@/lib/shop/load";

export const metadata: Metadata = { title: "New organization · My Wax Planner" };

export default function NewOrganizationPage() {
  return (
    <main className={pageMain}>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <NewOrganization />
      </Suspense>
    </main>
  );
}

async function NewOrganization() {
  const shop = await loadShop();
  return (
    <>
      <div>
        <BackLink fallback={shop ? "/" : "/team"} />
        <h1 className="text-2xl font-bold">{shop ? "Add your shop" : "New organization"}</h1>
      </div>
      <section className="rounded-2xl border border-line bg-surface p-4">
        <OrgForm save={createOrganization} submitLabel={shop ? "Add shop" : "Add organization"} />
      </section>
      <p className="text-sm text-muted">{shop ? "Next you can add your logo and your customers." : "Next you can add its skiers."}</p>
    </>
  );
}
