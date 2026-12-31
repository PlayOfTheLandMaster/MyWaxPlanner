import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SkierAvatar } from "@/components/skier-avatar";
import { panel } from "@/components/fold";
import { Row } from "@/components/row";
import { mainBtn } from "@/components/ui";
import { loadFormOptions } from "@/lib/history/load";
import { readerTimeZone } from "@/lib/reader-zone";
import { inUse, readDayWax, stillInBox } from "@/lib/shop/day-wax";
import { outOfRange, RANGE_COLUMNS, type RangeRow } from "@/lib/shop/day-wax-range";
import { nearbyIds } from "@/lib/shop/nearby";
import { customersHref, type Shop } from "@/lib/shop/load";
import { forecastable, loadVenues } from "@/lib/venues/load";
import { loadTodayVenue } from "@/lib/venues/today-load";
import { loadTech } from "@/lib/shop/tech-load";
import { STAFF_ROLE_LABELS, type StaffRole } from "@/lib/organizations/vocab";
import { DayWaxCard } from "./day-wax-card";
import { TechPicker } from "./tech-picker";

/**
 * Today for a shop (the owner's request, 29 December 2026): who it is, today's
 * wax and Record a wax job. No location, weather, day or mode: a shop does not know
 * where or when its customers will ski, and always picks its own waxes.
 */
export async function ShopToday({ shop, supabase }: { shop: Shop; supabase: SupabaseClient }) {
  const [waxes, options, tz, venues, spot, crew, waiting] = await Promise.all([supabase.from("user_products").select("id", { count: "exact", head: true }), loadFormOptions(supabase), readerTimeZone(), loadVenues(supabase), loadTodayVenue(supabase), shop.org ? loadTech(supabase, shop.org.id) : null, supabase.from("wax_sessions").select("id", { count: "exact", head: true }).eq("status", "planned").is("waxed_at", null)]);
  // Skis taken in and not waxed yet: they were only on Sessions, with nothing here to say so. A failed count says nothing.
  const toFinish = waiting.error ? 0 : (waiting.count ?? 0);
  const day = readDayWax(shop.org?.day_wax);
  const kept = stillInBox(day, options.waxes);
  const today = inUse(day, new Date(), tz);
  // A location used or added today, then the last one, then home.
  const placed = venues.filter(forecastable);
  const places = placed.map((v) => ({ id: v.id, name: v.name, region: v.region }));
  const start = [spot.id !== spot.home ? spot.id : null, day?.place?.venue_id, spot.home].find((id) => places.some((p) => p.id === id)) ?? "";
  const near = nearbyIds(placed, spot.home, [start, day?.place?.venue_id]);
  // A wax the temperature has left behind. A side line: without it the card is still right.
  const place = today ? (day?.place ?? null) : null;
  const ranges = place && kept.length > 0 ? await supabase.from("user_products").select(`id, product:products!inner (${RANGE_COLUMNS})`).in("id", kept.map((l) => l.wax)) : null;
  const unsuited = place
    ? kept.flatMap((l) => {
        const row = ranges?.data?.find((r) => r.id === l.wax);
        const why = row && outOfRange(l.role, row.product as unknown as RangeRow, place);
        return why ? [`${options.waxes.find((w) => w.id === l.wax)?.label} ${why}.`] : [];
      })
    : [];
  const todo = [
    !shop.org && { href: customersHref(shop), title: "Add your shop", detail: "Its name, and your website if you have one" },
    shop.org && !shop.logo && { href: `${customersHref(shop)}?edit=1`, title: "Add your logo", detail: "Shown here, and on your ski labels" },
    // Set Today's Wax lists the places near home, and a shop abroad was never told (the owner's question, 31 December 2026).
    shop.org && !spot.home && { href: "/venues", title: "Choose your home location", detail: "So Today's wax lists places near you" },
    // A failed count reads as nothing to do, rather than asking for waxes already added.
    waxes.count === 0 && { href: "/wax-box/add", title: "Add the waxes you use", detail: "They are then one tap away on every wax job" },
  ].filter((t) => t !== false && t !== null);
  const name = (
    <div className="flex min-w-0 items-center gap-2 text-sm">
      <span className="shrink-0 whitespace-nowrap text-muted">Waxing for</span>
      <SkierAvatar name="" photo={shop.icon} size="md" named />
      <span className="font-display min-w-0 text-xl font-semibold wrap-anywhere">{shop.org?.name ?? "Your shop"}</span>
    </div>
  );
  return (
    <>
      {/* A list that could not be read is left out, rather than shown as no staff. */}
      {crew && !crew.failed ? (
        <TechPicker tech={crew.tech} staff={crew.staff.map((s) => ({ id: s.id, name: s.name, detail: STAFF_ROLE_LABELS[s.role as StaffRole] ?? "Other" }))} staffHref={`${customersHref(shop)}#staff`}>
          {name}
        </TechPicker>
      ) : (
        name
      )}
      {todo.length > 0 && (
        <section aria-labelledby="todo-h" className="flex flex-col gap-2">
          <h2 id="todo-h" className="text-xl font-semibold">
            Set up your shop
          </h2>
          <div className={panel}>
            {todo.map((t) => (
              <Row key={t.title} {...t} />
            ))}
          </div>
        </section>
      )}
      {shop.org && options.waxes.some((w) => w.group === "glide" || w.group === "grip") && (
        <DayWaxCard waxes={options.waxes} layers={today ? kept : []} last={today ? [] : kept} place={place} unsuited={unsuited} venues={places} near={near} start={start} missing={today && kept.length < (day?.layers.length ?? 0)} />
      )}
      {shop.org && (
        <Link href="/history/new?record=1" className={`${mainBtn} peer-data-choosing:hidden`}>
          Record a wax job
        </Link>
      )}
      {toFinish > 0 && (
        <Link href="/plan" className="flex min-h-14 peer-data-choosing:hidden items-center justify-between gap-3 rounded-xl border border-accent bg-surface px-4 py-2 active:bg-tile">
          <span className="flex flex-col">
            <span className="font-semibold">
              {toFinish} {toFinish === 1 ? "wax job" : "wax jobs"} to finish
            </span>
            <span className="text-sm text-muted">Saved for later</span>
          </span>
          <span aria-hidden className="text-xl text-muted">
            ›
          </span>
        </Link>
      )}
    </>
  );
}
