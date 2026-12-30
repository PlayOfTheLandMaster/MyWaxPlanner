import { Suspense } from "react";
import { BackLink } from "@/components/nav-trail";
import type { Metadata } from "next";
import { loadSkierContext } from "@/lib/skiers/current";
import { loadShop } from "@/lib/shop/load";
import { SkiForm } from "../ski-form";
import { createSki } from "../actions";
import { PlanNote } from "@/components/plan-notice";
import { pageMain } from "@/components/ui";

export const metadata: Metadata = { title: "Add skis · My Wax Planner" };

export default function NewSkiPage({ searchParams }: PageProps<"/wax-box/skis/new">) {
  return (
    <main className={pageMain}>
      <div>
        <BackLink fallback="/wax-box/skis" />
        <Suspense fallback={<h1 className="text-2xl font-bold">Add skis</h1>}>
          <Heading searchParams={searchParams} />
        </Suspense>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Form searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

/** The customer a shop opened this for, who is then not asked again; null for anyone else. */
async function customerIn(searchParams: PageProps<"/wax-box/skis/new">["searchParams"]) {
  const [{ skier }, shop, { skiers }] = await Promise.all([searchParams, loadShop(), loadSkierContext()]);
  return (shop && skiers.find((k) => k.id === skier)) || null;
}

async function Heading({ searchParams }: { searchParams: PageProps<"/wax-box/skis/new">["searchParams"] }) {
  const customer = await customerIn(searchParams);
  return <h1 className="text-2xl font-bold wrap-anywhere">{customer ? `Add a pair of skis for ${customer.name}` : "Add skis"}</h1>;
}

async function Form({ searchParams }: { searchParams: PageProps<"/wax-box/skis/new">["searchParams"] }) {
  // ?skier=<id> (from a skier's page) picks the owner in advance; otherwise
  // the skier picked on Today.
  const skier = (await searchParams).skier;
  const [{ skiers, current, me }, customer] = await Promise.all([loadSkierContext(), customerIn(searchParams)]);
  return (
    <>
    <PlanNote kind="skis" />
    <SkiForm
      save={createSki}
      submitLabel="Save skis"
      skiers={skiers}
      me={me}
      ownerId={customer?.id}
      defaultSkier={typeof skier === "string" && skiers.some((k) => k.id === skier) ? skier : skier === "me" ? undefined : current?.id}
    />
    </>
  );
}
