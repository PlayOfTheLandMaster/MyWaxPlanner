import { BackLink } from "@/components/nav-trail";
import { ThumbImg } from "@/components/thumb-img";
import { panel } from "@/components/fold";
import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { SetupNext } from "@/components/setup-next";
import { createClient } from "@/lib/supabase/server";
import { AMOUNT_LABELS, CATEGORY_GROUPS, CATEGORY_LABELS } from "@/lib/catalogue/labels";
import { cataloguePhotoUrls, loadBox, waxPhotoUrls, type BoxRow } from "@/lib/wax-box/load";
import { rangeText } from "@/lib/wax-box/describe";
import { WaxBoxNav } from "@/components/wax-box-nav";
import { shoppingList } from "@/lib/wax-box/shopping";
import { BoxFold } from "./box-fold";
import { FluoroBadge } from "@/components/fluoro-badge";
import { ShopRow } from "./shop-row";
import { NamedBoxes } from "./named-boxes";
import { loadWaxBoxes } from "@/lib/wax-box/boxes";
import { createWaxBox, deleteWaxBox, renameWaxBox } from "./actions";

export const metadata: Metadata = { title: "Wax box · My Wax Planner" };

// The list shows each photo 56 px across: twice that, for sharp screens.
const THUMB = 112;

export default function WaxBoxPage({ searchParams }: PageProps<"/wax-box">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-4 py-6">
      {/* A tab, but still reached from somewhere: back to the page you came from, else Today. */}
      <BackLink fallback="/" fallbackLabel="Today" className="-mb-3 inline-flex min-h-11 items-center self-start text-sm text-link underline" />
      <h1 className="text-2xl font-bold">Wax box</h1>
      <WaxBoxNav current="waxes" />
      <SetupNext step="waxes" searchParams={searchParams} />
      <Link
        href="/wax-box/add"
        className="inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 font-semibold text-on-accent active:opacity-70"
      >
        Add a wax
      </Link>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Box searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Box({ searchParams }: { searchParams: PageProps<"/wax-box">["searchParams"] }) {
  // One wax just added, or several (Add a wax ticks several at once): each is marked.
  const raw = (await searchParams).added;
  const added = new Set(Array.isArray(raw) ? raw : raw ? [raw] : []);
  const supabase = await createClient();
  const [rows, boxes] = await Promise.all([loadBox(supabase), loadWaxBoxes(supabase)]);
  // The skier's own photo of each wax, else the shared list's picture for everyone.
  const [photos, shared] = await Promise.all([
    waxPhotoUrls(supabase, rows.map((r) => r.photo_path), THUMB),
    cataloguePhotoUrls(supabase, rows.map((r) => r.product.photo_path), THUMB),
  ]);
  const photoOf = (r: BoxRow) =>
    (r.photo_path ? photos.get(r.photo_path) : undefined) ?? (r.product.photo_path ? shared.get(r.product.photo_path) : undefined) ?? null;

  if (rows.length === 0) {
    return (
      <p className="rounded-xl border border-line bg-surface p-4 text-muted">
        Your wax box is empty. Add your waxes one at a time with <strong>Add a wax</strong>.
      </p>
    );
  }

  const byName = (a: BoxRow, b: BoxRow) =>
    `${a.product.brand.name} ${a.product.name}`.localeCompare(`${b.product.brand.name} ${b.product.name}`);

  // The shopping list (review item 22) replaced the Running low card: the last
  // fold, below the groups, folded like them (the owner's calls). It had its own
  // screen for a day; the owner asked for it here instead.
  const shop = shoppingList(rows);
  const toBuy = shop.empty.length + shop.low.length;

  return (
    <div className="flex flex-col gap-6">
      {CATEGORY_GROUPS.map((group) => {
        const inGroup = rows.filter((r) => r.product.category_group === group.key).sort(byName);
        if (inGroup.length === 0) return null;
        return (
          <section key={group.key}>
            <BoxFold
              forceOpen={inGroup.some((r) => added.has(r.id))}
              heading={
                <h2>
                  {group.label} <span className="font-normal text-muted">({inGroup.length})</span>
                </h2>
              }
            >
              {/* One panel per group, a row per wax (the owner's redesign, step 3). */}
              <ul className={panel}>
                {inGroup.map((r) => (
                  <WaxRow key={r.id} row={r} justAdded={added.has(r.id)} photo={photoOf(r)} />
                ))}
              </ul>
            </BoxFold>
          </section>
        );
      })}

      <section>
        <BoxFold
          forceOpen={false}
          heading={
            <h2>
              My wax boxes <span className="font-normal text-muted">({boxes.length + 1})</span>
            </h2>
          }
        >
          <NamedBoxes
            total={rows.length}
            boxes={boxes.map((b) => ({ id: b.id, name: b.name, count: b.items.filter((i) => rows.some((r) => r.id === i)).length }))}
            create={createWaxBox}
            rename={Object.fromEntries(boxes.map((b) => [b.id, renameWaxBox.bind(null, b.id)]))}
            remove={Object.fromEntries(boxes.map((b) => [b.id, deleteWaxBox.bind(null, b.id)]))}
          />
        </BoxFold>
      </section>

      <section>
        <BoxFold
          forceOpen={false}
          heading={
            <h2>
              Shopping list <span className="font-normal text-muted">({toBuy})</span>
            </h2>
          }
        >
          {toBuy === 0 ? (
            <p className="rounded-xl border border-line bg-surface p-4 text-muted">
              Nothing to buy: no wax in your box is marked Low or Empty.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-muted">
                Waxes marked Low or Empty. Once you have a new one, tap <strong>Bought it</strong>: it is marked Full and leaves
                the list.
              </p>
              {(
                [
                  ["Empty", shop.empty],
                  ["Low", shop.low],
                ] as const
              ).map(([label, part]) =>
                part.length === 0 ? null : (
                  <div key={label}>
                    <h3 className="mb-1 text-sm font-semibold">
                      {label} <span className="font-normal text-muted">({part.length})</span>
                    </h3>
                    <ul className={panel}>
                      {part.map((r) => (
                        <ShopRow key={r.id} row={r} photo={photoOf(r)} />
                      ))}
                    </ul>
                  </div>
                ),
              )}
            </div>
          )}
        </BoxFold>
      </section>
    </div>
  );
}

function WaxRow({ row, justAdded, photo }: { row: BoxRow; justAdded: boolean; photo: string | null }) {
  const p = row.product;
  const range = rangeText(p);
  const low = row.amount_left === "low" || row.amount_left === "empty";

  return (
    <li>
      <Link
        href={`/wax-box/${row.id}`}
        aria-current={justAdded ? "true" : undefined}
        className={`block p-3 active:bg-tile ${justAdded ? "bg-active" : ""}`}
      >
        <div className="flex items-start justify-between gap-3">
          {/* The container's photo, when there is one, so the wax can be spotted in the box. */}
          {photo && (
            <ThumbImg src={photo} alt="" loading="lazy" className="size-14 shrink-0 rounded-lg bg-tile object-cover" />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">
              {p.brand.name} {p.name}
              <FluoroBadge status={p.fluoro_status} />
            </p>
            <p className="text-sm text-muted">{CATEGORY_LABELS[p.category]}</p>
            {range && <p className="text-sm">{range}</p>}
            {row.discontinued && <p className="text-sm text-muted">Discontinued</p>}
          </div>
          <span className={`shrink-0 rounded-full bg-tile px-2 py-0.5 text-xs font-medium ${low ? "text-danger" : ""}`}>
            {AMOUNT_LABELS[row.amount_left]}
          </span>
        </div>
        {justAdded && <p className="mt-1 text-sm text-link">Just added</p>}
      </Link>
    </li>
  );
}
