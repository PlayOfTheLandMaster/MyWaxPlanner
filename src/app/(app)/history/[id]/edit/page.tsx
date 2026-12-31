import { Suspense } from "react";
import { BackLink } from "@/components/nav-trail";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { loadFormOptions, loadSession } from "@/lib/history/load";
import { formOwner, skisOf } from "@/lib/skis/owner";
import { loadSkierContext } from "@/lib/skiers/current";
import { SessionForm, type SessionInitial } from "../../session-form";
import { saveSession } from "../../actions";
import { saveShopJob } from "../../shop-actions";
import { CustomerCard } from "../../new/shop-job";
import { loadTech } from "@/lib/shop/tech-load";
import { customersHref, loadShop } from "@/lib/shop/load";
import { TechFirst } from "@/components/shop/tech-first";
import { pageMain } from "@/components/ui";

export const metadata: Metadata = { title: "Edit session · My Wax Planner" };

export default function EditSessionPage({ params, searchParams }: PageProps<"/history/[id]/edit">) {
  return (
    <main className={pageMain}>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Edit params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Edit({
  params,
  searchParams,
}: {
  params: PageProps<"/history/[id]/edit">["params"];
  searchParams: PageProps<"/history/[id]/edit">["searchParams"];
}) {
  const { id } = await params;
  // Arriving from "How did it go?" with something to correct.
  const thenRaw = (await searchParams).then;
  const then = (Array.isArray(thenRaw) ? thenRaw[0] : (thenRaw ?? "")).split(",");
  const fix = [then.includes("layers") ? "what went on the skis" : null, then.includes("conditions") ? "the actual conditions" : null].filter(
    Boolean,
  );
  const supabase = await createClient();
  const [session, allOptions, who, shop] = await Promise.all([loadSession(supabase, id), loadFormOptions(supabase), loadSkierContext(), loadShop()]);
  if (!session) notFound();
  // Only the skis of the person this session is for.
  const owner = formOwner(allOptions.skis, session, null);
  const ownerName = owner ? (who.skiers.find((k) => k.id === owner)?.name ?? who.me) : who.me;
  const options = { ...allOptions, skis: skisOf(allOptions.skis, owner) };

  const initial: SessionInitial = {
    ...session,
    actual: session.actual,
    layers: session.layers.map((l) => ({
      zone: l.zone,
      layer_role: l.layer_role ?? "",
      user_product_id: l.user_product_id ?? "",
      // A wax that has left the box is shown by name, so the edit keeps it.
      custom_product:
        l.custom_product ?? (l.user_product_id ? "" : l.product ? `${l.product.brand.name} ${l.product.name}` : ""),
      method: l.method ?? "",
      iron_temp_c: l.iron_temp_c === null ? "" : String(l.iron_temp_c),
      passes: l.passes === null ? "" : String(l.passes),
      scrape_brush_steps: l.scrape_brush_steps ?? "",
    })),
  };

  // A shop's wax job, finished or saved for later, has the shop's own form. An older one with a day and a place keeps the full form.
  if (shop?.org && session.awaiting_ski) {
    const finished = session.waxed_at !== null;
    const crew = finished ? null : await loadTech(supabase, shop.org.id);
    if (crew?.failed) throw new Error("Could not read who is waxing.");
    const by = crew ? crew.tech?.name : session.waxed_by;
    const { data: place, error } = owner
      ? await supabase.from("skier_organizations").select("customer_id").eq("organization_id", shop.org.id).eq("skier_id", owner).maybeSingle()
      : { data: null, error: null };
    if (error) throw new Error(`Could not read the customer: ${error.message}`);
    const head = (
      <div>
        <BackLink fallback={finished ? `/session/${id}` : "/plan"} />
        <h1 className="text-2xl font-bold">{finished ? "Edit this wax job" : "Finish this wax job"}</h1>
      </div>
    );
    if (crew && !crew.tech) {
      return (
        <>
          {head}
          <TechFirst staff={crew.staff} staffHref={`${customersHref(shop)}#staff`} />
        </>
      );
    }
    return (
      <>
        {head}
        <CustomerCard name={ownerName} customerId={(place?.customer_id as string | null) ?? null} change={null} tech={by ?? undefined} />
        <SessionForm
          options={options}
          save={saveShopJob.bind(null, id)}
          // Taken in earlier, waxed now.
          initial={{ ...initial, venue_id: null, occurred_at: finished ? session.occurred_at : new Date().toISOString() }}
          submitLabel={finished ? "Save changes" : "Finish"}
          cancelHref={`/session/${id}`}
          hidden={{ record: "1", later: "1" }}
          shop={{ transaction: session.transaction_no ?? "", expected: session.expected_temp_c, hotBox: session.hot_box, finished }}
          skiOwner={owner}
          skiOwnerName={ownerName}
          draftName={`edit:${id}`}
        />
      </>
    );
  }

  return (
    <>
      <div>
        <BackLink fallback={`/history/${id}`} />
        <h1 className="text-2xl font-bold">Edit session</h1>
      </div>
      {fix.length > 0 && (
        <p role="status" className="rounded-lg border border-accent bg-tile p-3 text-sm">
          Ratings saved. Now correct {fix.join(" and ")} below, then Save changes.
        </p>
      )}
      <SessionForm options={options} save={saveSession.bind(null, id)} initial={initial} submitLabel="Save changes" cancelHref={`/history/${id}`} skiOwner={owner} skiOwnerName={ownerName} draftName={`edit:${id}`} />
    </>
  );
}
