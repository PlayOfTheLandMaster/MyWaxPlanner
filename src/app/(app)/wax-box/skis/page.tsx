import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { panel } from "@/components/fold";
import { SkierAvatar, skierTile } from "@/components/skier-avatar";
import { BackLink } from "@/components/nav-trail";
import Link from "next/link";
import type { Metadata } from "next";
import { ConfirmDelete } from "@/components/confirm-delete";
import { deleteSki } from "./actions";
import { showSkiCode } from "@/lib/skis/code";
import { SetupNext } from "@/components/setup-next";
import { createClient } from "@/lib/supabase/server";
import { WaxBoxNav } from "@/components/wax-box-nav";
import { loadSkierContext } from "@/lib/skiers/current";
import { loadShop } from "@/lib/shop/load";
import { SKI_CATEGORY_LABELS, TECHNIQUE_LABELS, type SkiCategory, type Technique } from "@/lib/skis/input";
import { BrandLogo } from "@/components/brand-logo";
import { cookies } from "next/headers";
import { SkiChart } from "@/components/ski-chart";
import { loadChartPref } from "@/lib/chart/prefs-load";
import { RememberSkisView } from "@/components/remember-skis-view";
import { loadChartRows } from "@/lib/skis/chart-load";
import { CustomerSearch } from "@/components/shop/customer-box";
import { loadCustomers } from "@/lib/shop/customers";
import { btnLink, pageMain } from "@/components/ui";

export const metadata: Metadata = { title: "Skis · My Wax Planner" };

type Ski = {
  id: string;
  code: string;
  skier_id: string | null;
  name: string;
  technique: Technique;
  category: SkiCategory | null;
  brand: string | null;
  model: string | null;
  grind: string | null;
  length_cm: number | null;
};

export default function SkisPage({ searchParams }: PageProps<"/wax-box/skis">) {
  return (
    <main className={pageMain}>
      <BackLink fallback="/wax-box" className="inline-flex min-h-11 items-center self-start text-sm text-link underline" />
      <h1 className="text-2xl font-bold">Wax box</h1>
      <WaxBoxNav current="skis" />
      <SetupNext step="skis" searchParams={searchParams} />
      <Link
        href="/wax-box/skis/new"
        className={btnLink}
      >
        Add skis
      </Link>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <SkiList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function SkiList({ searchParams }: { searchParams: PageProps<"/wax-box/skis">["searchParams"] }) {
  const params = await searchParams;
  const wanted = params.skier;
  // List or Chart (the owner's request): from the address, else the last one picked on this device.
  const asked = params.view === "chart" || params.view === "list" ? params.view : null;
  const view = asked ?? ((await cookies()).get("skisView")?.value === "chart" ? "chart" : "list");
  const supabase = await createClient();
  const [who, shop, { data, error }] = await Promise.all([
    loadSkierContext(),
    loadShop(),
    supabase
      .from("skis")
      .select("id, code, skier_id, name, technique, category, brand, model, grind, length_cm")
      .order("technique")
      .order("name"),
  ]);
  if (error) {
    return (
      <p role="alert" className="text-sm text-danger">
        Could not read your skis: {error.message}
      </p>
    );
  }
  const skiers = who.skiers;
  const all = (data ?? []) as Ski[];
  if (all.length === 0) {
    return (
      <EmptyState href="/wax-box/skis/new" label="Add your first pair">
        No skis yet. Add each pair you wax, so plans know their technique, grip type and grind.
      </EmptyState>
    );
  }

  // Grouped by owner: me first, then each skier A–Z. A chip shows one owner.
  // Everyone who has skis, plus the picked skier even before their first pair.
  const owners = [{ id: "me", name: who.me, photo_url: who.mePhoto }, ...skiers].filter(
    // A shop finds its customer in the box below, who may have no skis yet.
    (o) => (shop ? o.id === wanted : o.id === who.key) || all.some((k) => (o.id === "me" ? k.skier_id === null : k.skier_id === o.id)),
  );
  // No choice in the address: Everyone (the owner's call; it was the skier picked on Today).
  const askedOwner = typeof wanted === "string" && owners.some((o) => o.id === wanted) ? wanted : undefined;
  const pick = skiers.length === 0 ? undefined : askedOwner;
  const shown = owners.filter((o) => !pick || o.id === pick);
  const ownerOf = (k: Ski) => (k.skier_id === null ? "me" : k.skier_id);
  const shownSkis = all.filter((k) => shown.some((o) => o.id === ownerOf(k)));
  const skierName = (id: string | null) => (id === null ? who.me : (skiers.find((k) => k.id === id)?.name ?? (shop ? "A customer" : "A skier")));
  const viewHref = (v: "list" | "chart") => `/wax-box/skis?view=${v}${typeof wanted === "string" ? `&skier=${wanted}` : ""}`;
  const viewLink = (v: "list" | "chart", label: string) => (
    <Link
      href={viewHref(v)}
      aria-current={view === v ? "page" : undefined}
      className={`flex min-h-11 flex-1 items-center justify-center rounded-lg px-4 text-sm font-semibold active:bg-tile ${view === v ? "bg-tile text-ink" : "text-muted"}`}
    >
      {label}
    </Link>
  );

  return (
    <div className="flex flex-col gap-5">
      {/* No "Waxing for" picker here (the owner's call): the skier waxed for is
          picked on Today. The photos below only choose whose skis this list shows. */}
      {shop?.org && <CustomerSearch customers={await loadCustomers(supabase, shop.org.id)} to="/wax-box/skis?skier=CUSTOMER" />}
      {shop && pick && (
        <p className="flex flex-wrap items-center gap-x-3 rounded-xl border border-line bg-surface px-4 text-sm">
          <span className="py-2">
            Only <strong>{skierName(pick === "me" ? null : pick)}</strong>
          </span>
          <Link href="/wax-box/skis?skier=all" className="inline-flex min-h-11 items-center text-link underline">
            Show everyone
          </Link>
        </p>
      )}
      {!shop && owners.length > 1 && (
        <nav aria-label="Owner" className="flex flex-wrap gap-2">
          {[{ id: undefined as string | undefined, name: "Everyone", photo_url: null as string | null | undefined }, ...owners].map((o) => (
            <Link
              key={o.id ?? "all"}
              href={`/wax-box/skis?skier=${o.id ?? "all"}`}
              aria-current={pick === o.id ? "true" : undefined}
              aria-label={o.name}
              className={skierTile(pick === o.id)}
            >
              <SkierAvatar name={o.name} photo={o.photo_url} selected={pick === o.id} group={o.id === undefined} />
            </Link>
          ))}
        </nav>
      )}
      <RememberSkisView view={view} />
      <nav aria-label="Show as" className="flex gap-1 rounded-xl border border-line bg-surface p-1">
        {viewLink("list", "List")}
        {viewLink("chart", "Chart")}
      </nav>
      {view === "chart" ? (
        // Wider than the page's column, centred on the screen: a chart of many columns needs the room.
        <div className="relative left-1/2 w-[min(72rem,calc(100vw-2rem))] lg:w-[min(72rem,calc(100vw-16rem))] -translate-x-1/2">
          <SkiChart
            accountPref={await loadChartPref("wax.skiChart")}
            rows={await loadChartRows(
              supabase,
              shownSkis.map((k) => ({
                id: k.id,
                code: k.code,
                skier_id: k.skier_id,
                name: k.name,
                technique: TECHNIQUE_LABELS[k.technique],
                gripType: k.category ? SKI_CATEGORY_LABELS[k.category] : null,
                maker: [k.brand, k.model].filter(Boolean).join(" ") || null,
                grind: k.grind,
                length: k.length_cm,
                skin: k.category === "skin",
              })),
              skierName,
            )}
          />
        </div>
      ) : (
      shown.map((o) => (
        <section key={o.id}>
          {owners.length > 1 && <h2 className="mb-2 font-semibold">{o.name}</h2>}
          {all.some((k) => (o.id === "me" ? k.skier_id === null : k.skier_id === o.id)) ? (
            <SkiRows skis={all.filter((k) => (o.id === "me" ? k.skier_id === null : k.skier_id === o.id))} />
          ) : (
            <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">
              No skis for {o.name} yet.{" "}
              <Link href={`/wax-box/skis/new?skier=${o.id}`} className="text-link underline">
                {shop && o.id !== "me" ? `Add a pair of skis for ${o.name}` : "Add skis"}
              </Link>
            </p>
          )}
        </section>
      ))
      )}
    </div>
  );
}

function SkiRows({ skis }: { skis: Ski[] }) {
  return (
    // One panel, a row per pair (the owner's redesign, step 3).
    <ul className={panel}>
      {skis.map((s) => (
        <li key={s.id} className="flex items-center gap-1 pr-2">
          <Link href={`/wax-box/skis/${s.id}`} className="flex min-w-0 flex-1 items-center gap-3 p-3 active:bg-tile">
            <BrandLogo brand={s.brand} />
            <span className="min-w-0 flex-1">
            <p className="truncate font-medium">{s.name}</p>
            <p className="truncate text-sm text-muted">
              {[
                TECHNIQUE_LABELS[s.technique],
                s.category ? SKI_CATEGORY_LABELS[s.category] : null,
                [s.brand, s.model].filter(Boolean).join(" ") || null,
                s.length_cm ? `${s.length_cm} cm` : null,
                s.grind,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p className="text-sm text-muted">Ski ID {showSkiCode(s.code)}</p>
            </span>
          </Link>
          <ConfirmDelete action={deleteSki.bind(null, s.id, "list")} label={s.name} />
        </li>
      ))}
    </ul>
  );
}
