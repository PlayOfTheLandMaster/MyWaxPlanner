import { BackLink } from "@/components/nav-trail";
import { EmptyState } from "@/components/empty-state";
import { ThumbImg } from "@/components/thumb-img";
import { panel } from "@/components/fold";
import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { SetupNext } from "@/components/setup-next";
import { createClient } from "@/lib/supabase/server";
import { AMOUNT_LABELS, CATEGORY_GROUPS, CATEGORY_LABELS } from "@/lib/catalogue/labels";
import { cataloguePhotoUrls, loadBox, loadProducts, waxPhotoUrls, type BoxRow } from "@/lib/wax-box/load";
import { rangeText } from "@/lib/wax-box/describe";
import { WaxBoxNav } from "@/components/wax-box-nav";
import { shoppingList } from "@/lib/wax-box/shopping";
import { BoxFold } from "./box-fold";
import { FluoroBadge } from "@/components/fluoro-badge";
import { ShopRow } from "./shop-row";
import { NamedBoxes } from "./named-boxes";
import { loadShop } from "@/lib/shop/load";
import { loadWaxBoxes } from "@/lib/wax-box/boxes";
import { createWaxBox, deleteWaxBox, quickAddWax, renameWaxBox } from "./actions";
import { btnSecondaryLink, pageMain } from "@/components/ui";
import { BoxSearch } from "./box-search";
import { addable, boxHref, boxOrder } from "@/lib/wax-box/quick";
import { searchWaxes } from "@/lib/wax-box/search";
import { SubmitButton } from "@/components/submit-button";
import type { WaxBox } from "@/lib/wax-box/boxes";

// Shared-list matches shown at once; a word more narrows it.
const SHOWN = 30;

export const metadata: Metadata = { title: "Wax box · My Wax Planner" };

// The list shows each photo 56 px across: twice that, for sharp screens.
const THUMB = 112;

export default function WaxBoxPage({ searchParams }: PageProps<"/wax-box">) {
  return (
    <main className={pageMain}>
      {/* A tab, but still reached from somewhere: back to the page you came from, else Today. */}
      <BackLink fallback="/" fallbackLabel="Today" className="-mb-3 inline-flex min-h-11 items-center self-start text-sm text-link underline" />
      <h1 className="text-2xl font-bold">Wax box</h1>
      <WaxBoxNav current="waxes" />
      <SetupNext step="waxes" searchParams={searchParams} />
      {/* Quick add (layout 4): find a wax here, one tap adds it. The full Add a wax stays for typing one in. */}
      <Suspense fallback={<div className="min-h-11" />}>
        <BoxSearch />
      </Suspense>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Box searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Box({ searchParams }: { searchParams: PageProps<"/wax-box">["searchParams"] }) {
  const params = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v ?? "");
  // One wax just added, or several (Add a wax ticks several at once): each is marked.
  const raw = params.added;
  const added = new Set(Array.isArray(raw) ? raw : raw ? [raw] : []);
  const q = first(params.q).trim().slice(0, 100);
  const supabase = await createClient();
  const shop = await loadShop();
  // Named boxes only choose what a plan suggests from, so a shop has none. Any made before are kept, out of sight.
  const [allRows, boxes] = await Promise.all([loadBox(supabase), shop ? [] : loadWaxBoxes(supabase)]);
  // The named box that is open: the list shows its waxes, and quick add puts a wax in it.
  const openBox = boxes.find((b) => b.id === first(params.box)) ?? null;
  const openIds = openBox ? new Set(openBox.items) : null;
  const rows = openIds ? allRows.filter((r) => openIds.has(r.id)) : allRows;
  // The skier's own photo of each wax, else the shared list's picture for everyone.
  const [photos, shared] = await Promise.all([
    waxPhotoUrls(supabase, rows.map((r) => r.photo_path), THUMB),
    cataloguePhotoUrls(supabase, rows.map((r) => r.product.photo_path), THUMB),
  ]);
  const photoOf = (r: BoxRow) =>
    (r.photo_path ? photos.get(r.photo_path) : undefined) ?? (r.product.photo_path ? shared.get(r.product.photo_path) : undefined) ?? null;

  const chips = <BoxChips boxes={boxes} open={openBox} q={q} />;

  if (q) {
    // Searching: your own matches first, then the shared list's, each a tap to add.
    const mine = new Set(searchWaxes(rows.map((r) => r.product), q, new Set(), Infinity).map((p) => p.id));
    const own = boxOrder(rows.filter((r) => mine.has(r.product.id)));
    const owned = new Map(allRows.map((r) => [r.product.id, r.id]));
    const matches = searchWaxes(await loadProducts(supabase), q, addable(owned, openIds), Infinity);
    const results = matches.slice(0, SHOWN);
    const pictures = await cataloguePhotoUrls(supabase, results.map((p) => p.photo_path), THUMB);
    const where = openBox ? openBox.name : "your box";
    return (
      <div className="flex flex-col gap-6">
        {chips}
        <section className="flex flex-col gap-2">
          <h2>
            In {where} <span className="font-normal text-muted">({own.length})</span>
          </h2>
          {own.length === 0 ? (
            <p className="text-sm text-muted">None of yours match “{q}”.</p>
          ) : (
            <ul className={panel}>
              {own.map((r) => (
                <WaxRow key={r.id} row={r} justAdded={added.has(r.id)} photo={photoOf(r)} />
              ))}
            </ul>
          )}
        </section>
        <section className="flex flex-col gap-2">
          <h2>
            Add from the shared list <span className="font-normal text-muted">({matches.length})</span>
          </h2>
          {results.length === 0 ? (
            <p className="text-sm text-muted">Nothing on the shared list matches “{q}”. Add it as a new wax below.</p>
          ) : (
            <>
              <p className="text-sm text-muted">
                Tap a wax to add it{openBox ? ` to ${openBox.name} and your wax box` : " to your wax box"}.
                {matches.length > results.length && ` Showing the first ${results.length}: add a word to narrow it, such as a colour.`}
              </p>
              <ul className={panel}>
                {results.map((p) => {
                  const range = rangeText(p);
                  return (
                    <li key={p.id}>
                      <form action={quickAddWax}>
                        <input type="hidden" name="product" value={p.id} />
                        {openBox && <input type="hidden" name="box" value={openBox.id} />}
                        <input type="hidden" name="q" value={q} />
                        <SubmitButton
                          pendingNote="Adding…"
                          aria-label={`Add ${p.brand.name} ${p.name}`}
                          className="flex min-h-14 w-full items-center gap-3 px-3 py-1 text-left active:bg-tile disabled:opacity-60"
                        >
                          {p.photo_path && pictures.get(p.photo_path) && (
                            <ThumbImg src={pictures.get(p.photo_path)!} alt="" loading="lazy" className="size-12 shrink-0 rounded-lg bg-tile object-cover" />
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate leading-snug font-medium">
                              {p.brand.name} {p.name}
                            </span>
                            <span className="block truncate text-sm/tight text-muted">
                              {CATEGORY_LABELS[p.category]}
                              {range ? ` · ${range}` : ""}
                              {owned.has(p.id) ? " · in your wax box" : ""}
                            </span>
                          </span>
                          <span
                            aria-hidden
                            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-2xl font-bold text-on-accent"
                          >
                            +
                          </span>
                        </SubmitButton>
                      </form>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          <Link href="/wax-box/add" className={`${btnSecondaryLink} self-start`}>
            Add a wax not on the list
          </Link>
        </section>
      </div>
    );
  }

  if (allRows.length === 0) {
    return (
      <EmptyState href="/wax-box/add" label="Add your first wax">
        Your wax box is empty. The app suggests waxes only from what is in it. Search above for yours, or:
      </EmptyState>
    );
  }

  // The shopping list (review item 22) replaced the Running low card: the last
  // fold, below the groups, folded like them (the owner's calls). It had its own
  // screen for a day; the owner asked for it here instead.
  const list = shoppingList(allRows);
  const toBuy = list.empty.length + list.low.length;

  return (
    <div className="flex flex-col gap-6">
      {chips}
      <Link href="/wax-box/add" className={`${btnSecondaryLink} self-start`}>
        Add a wax
      </Link>
      {openBox && rows.length === 0 && (
        <p className="rounded-xl border border-line bg-surface p-4 text-muted">
          Nothing in {openBox.name} yet. Search above and tap + to put a wax in it.
        </p>
      )}
      {CATEGORY_GROUPS.map((group) => {
        const inGroup = boxOrder(rows.filter((r) => r.product.category_group === group.key));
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

      {!shop && <section>
        <BoxFold
          forceOpen={false}
          heading={
            <h2>
              My wax boxes <span className="font-normal text-muted">({boxes.length + 1})</span>
            </h2>
          }
        >
          <NamedBoxes
            total={allRows.length}
            boxes={boxes.map((b) => ({ id: b.id, name: b.name, count: b.items.filter((i) => allRows.some((r) => r.id === i)).length }))}
            create={createWaxBox}
            rename={Object.fromEntries(boxes.map((b) => [b.id, renameWaxBox.bind(null, b.id)]))}
            remove={Object.fromEntries(boxes.map((b) => [b.id, deleteWaxBox.bind(null, b.id)]))}
          />
        </BoxFold>
      </section>}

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
                  ["Empty", list.empty],
                  ["Low", list.low],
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

/**
 * Which waxes the list shows: all of them, or one named box. The box that is
 * open is also where quick add puts a wax (layout 4). Only with a named box.
 */
function BoxChips({ boxes, open, q }: { boxes: WaxBox[]; open: WaxBox | null; q: string }) {
  if (boxes.length === 0) return null;
  const chips = [{ id: "", name: "All my waxes" }, ...boxes];
  return (
    <nav aria-label="Which waxes" className="flex flex-wrap gap-2">
      {chips.map((b) => {
        const on = (open?.id ?? "") === b.id;
        return (
          <Link
            key={b.id || "all"}
            href={boxHref({ q, box: b.id })}
            replace
            scroll={false}
            aria-current={on ? "true" : undefined}
            className={`flex min-h-11 items-center rounded-full border px-4 text-sm ${on ? "border-accent bg-accent font-semibold text-on-accent" : "border-line bg-surface active:bg-tile"}`}
          >
            {b.name}
          </Link>
        );
      })}
    </nav>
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
        className={`block px-3 py-1.5 active:bg-tile ${justAdded ? "bg-active" : ""}`}
      >
        <div className="flex items-start justify-between gap-3">
          {/* The container's photo, when there is one, so the wax can be spotted in the box. */}
          {photo && (
            <ThumbImg src={photo} alt="" loading="lazy" className="size-14 shrink-0 rounded-lg bg-tile object-cover" />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate leading-snug font-medium">
              {p.brand.name} {p.name}
              <FluoroBadge status={p.fluoro_status} />
            </p>
            <p className="text-sm/tight text-muted">{CATEGORY_LABELS[p.category]}</p>
            {range && <p className="text-sm/tight">{range}</p>}
            {row.discontinued && <p className="text-sm/tight text-muted">Discontinued</p>}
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
