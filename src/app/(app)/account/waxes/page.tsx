import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BackLink } from "@/components/nav-trail";
import { allRows } from "@/lib/supabase/all-rows";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/auth/current-user";
import { loadChartPref } from "@/lib/chart/prefs-load";
import { isAdmin } from "@/lib/learn/load";
import { rangeText } from "@/lib/wax-box/describe";
import type { SheetRow } from "@/lib/wax-box/details";
import type { FluoroStatus, HumidityBand, SnowType, TemperatureBasis } from "@/lib/catalogue/vocab";
import { WaxSheet } from "./wax-sheet";
import { pageMain } from "@/components/ui";

export const metadata: Metadata = { title: "Wax details · My Wax Planner" };

// The admin's spreadsheet for filling in gaps (the enhancement batch, item 2):
// a row a wax, four cells to fill, the rest shown for reference.
export default function WaxDetailsPage({ searchParams }: PageProps<"/account/waxes">) {
  return (
    <main className={pageMain}>
      <BackLink fallback="/account/admin" className="inline-flex min-h-11 items-center self-start text-sm text-link underline" />
      <h1 className="text-2xl font-bold">Wax details</h1>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Sheet searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const tabClass = (on: boolean) =>
  `inline-flex min-h-11 flex-1 items-center justify-center rounded-lg border px-3 text-sm ${on ? "border-accent bg-tile font-semibold" : "border-line bg-surface active:bg-tile"}`;

async function Sheet({ searchParams }: { searchParams: PageProps<"/account/waxes">["searchParams"] }) {
  const supabase = await createClient();
  const [user, admin, sp, pref] = await Promise.all([currentUser(), isAdmin(supabase), searchParams, loadChartPref("wax.waxDetails")]);
  if (!user || !admin) notFound();
  const mine = sp.tab === "mine";

  const { data, error } = await allRows((from, to) => {
    const query = supabase
      .from("products")
      .select(
        `id, name, category, category_group, form, published_temp_min_c, published_temp_max_c, temp_min_c, temp_max_c,
         old_published_temp_min_c, old_published_temp_max_c, old_temp_min_c, old_temp_max_c,
         snow_types, humidity_bands, fluoro_status, iron_temp_c, brand:brands!inner (name, temperature_basis)`,
      )
      .eq("active", true)
      .order("id")
      .range(from, to);
    return mine ? query.eq("created_by", user.id) : query.is("created_by", null);
  });
  if (error) throw new Error(`The waxes could not be loaded: ${error.message}`);

  const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
  const rows: SheetRow[] = (data ?? [])
    .map((p) => {
      const brand = p.brand as unknown as { name: string; temperature_basis: TemperatureBasis };
      return {
        id: p.id as string,
        brand: brand.name,
        name: p.name as string,
        category: p.category as string,
        group: (p.category_group as string | null) ?? "other",
        form: p.form as string | null,
        range: rangeText({
          published_temp_min_c: num(p.published_temp_min_c),
          published_temp_max_c: num(p.published_temp_max_c),
          temp_min_c: num(p.temp_min_c),
          temp_max_c: num(p.temp_max_c),
          old_published_temp_min_c: num(p.old_published_temp_min_c),
          old_published_temp_max_c: num(p.old_published_temp_max_c),
          old_temp_min_c: num(p.old_temp_min_c),
          old_temp_max_c: num(p.old_temp_max_c),
          brand,
        }),
        iron_temp_c: num(p.iron_temp_c),
        snow_types: (p.snow_types ?? []) as SnowType[],
        humidity_bands: (p.humidity_bands ?? []) as HumidityBand[],
        fluoro_status: p.fluoro_status as FluoroStatus,
      };
    })
    .sort((a, b) => a.brand.localeCompare(b.brand) || a.name.localeCompare(b.name));

  return (
    <>
      <p className="text-sm text-muted">
        Fill in the gaps a cell at a time: each change is saved as you make it. Brand, name, type and range are shown for
        reference and are changed on the wax&apos;s own page.
      </p>
      <nav aria-label="Which waxes" className="flex gap-2">
        <Link href="/account/waxes" replace className={tabClass(!mine)} aria-current={!mine ? "page" : undefined}>
          Shared waxes
        </Link>
        <Link href="/account/waxes?tab=mine" replace className={tabClass(mine)} aria-current={mine ? "page" : undefined}>
          My typed-in waxes
        </Link>
      </nav>
      {/* Keyed on the tab, so switching starts the filters afresh. */}
      <WaxSheet key={mine ? "mine" : "shared"} rows={rows} accountPref={pref} />
    </>
  );
}
