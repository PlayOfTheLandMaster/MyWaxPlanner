import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { panel } from "@/components/fold";
import { ThumbImg } from "@/components/thumb-img";
import { SubmitButton } from "@/components/submit-button";
import { createClient } from "@/lib/supabase/server";
import { CATEGORY_LABELS } from "@/lib/catalogue/labels";
import { cataloguePhotoUrls, loadBox, waxPhotoUrls, type BoxRow } from "@/lib/wax-box/load";
import { rangeText } from "@/lib/wax-box/describe";
import { shoppingList } from "@/lib/wax-box/shopping";
import { setAmount } from "../actions";

export const metadata: Metadata = { title: "Shopping list · My Wax Planner" };

// Photos are shown 44 px across: twice that, for sharp screens.
const THUMB = 88;

// Review item 22, as the owner chose it from a drawing: the waxes in the box
// marked Empty or Low, with Bought it to mark one Full. A Copy the list button was
// drawn and left out at the owner's word. It replaced the
// Running low card at the foot of Wax box.
export default function ShoppingPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-4 py-6">
      <Link href="/wax-box" className="-mb-3 inline-flex min-h-11 items-center self-start text-sm text-link underline">
        ← Wax box
      </Link>
      <h1 className="text-2xl font-bold">Shopping list</h1>
      <p>
        Waxes in your box marked Low or Empty. Once you have a new one, tap <strong>Bought it</strong> and it is marked Full and
        leaves the list.
      </p>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <List />
      </Suspense>
    </main>
  );
}

async function List() {
  const supabase = await createClient();
  const rows = await loadBox(supabase);
  const list = shoppingList(rows);
  if (list.empty.length + list.low.length === 0) {
    return (
      <p className="rounded-xl border border-line bg-surface p-4 text-muted">
        Nothing to buy: no wax in your box is marked Low or Empty.
      </p>
    );
  }

  const listed = [...list.empty, ...list.low];
  const [photos, shared] = await Promise.all([
    waxPhotoUrls(supabase, listed.map((r) => r.photo_path), THUMB),
    cataloguePhotoUrls(supabase, listed.map((r) => r.product.photo_path), THUMB),
  ]);
  const photoOf = (r: BoxRow) =>
    (r.photo_path ? photos.get(r.photo_path) : undefined) ?? (r.product.photo_path ? shared.get(r.product.photo_path) : undefined) ?? null;

  return (
    <div className="flex flex-col gap-5">
      {(
        [
          ["empty", "Empty", list.empty],
          ["low", "Low", list.low],
        ] as const
      ).map(([key, label, part]) =>
        part.length === 0 ? null : (
          <section key={key} aria-labelledby={`shop-${key}`}>
            <h2 id={`shop-${key}`} className="mb-2">
              {label} <span className="font-normal text-muted">({part.length})</span>
            </h2>
            <ul className={panel}>
              {part.map((r) => (
                <ShopRow key={r.id} row={r} photo={photoOf(r)} />
              ))}
            </ul>
          </section>
        ),
      )}
    </div>
  );
}

function ShopRow({ row, photo }: { row: BoxRow; photo: string | null }) {
  const p = row.product;
  const range = rangeText(p);
  return (
    <li className="flex items-center gap-3 px-3 py-2">
      {/* The name opens the wax's page, as on Wax box; Bought it sits outside the link. */}
      <Link href={`/wax-box/${row.id}`} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 active:bg-tile">
        {photo ? (
          <ThumbImg src={photo} alt="" loading="lazy" className="size-11 shrink-0 rounded-lg bg-tile object-cover" />
        ) : (
          <span aria-hidden className="size-11 shrink-0 rounded-lg bg-tile" />
        )}
        <span className="min-w-0">
          <span className="block truncate font-medium">
            {p.brand.name} {p.name}
          </span>
          <span className="block truncate text-sm text-muted">
            {CATEGORY_LABELS[p.category]}
            {range ? ` · ${range}` : ""}
          </span>
          {/* Still listed (the owner's call): something for that temperature is still needed. */}
          {row.discontinued && <span className="block text-sm text-muted">Discontinued: find a replacement</span>}
        </span>
      </Link>
      <form action={setAmount.bind(null, row.id)} className="shrink-0">
        <input type="hidden" name="amount_left" value="full" />
        <SubmitButton
          pendingLabel="Saving…"
          className="min-h-11 rounded-lg border border-accent bg-surface px-3 text-sm font-semibold text-link active:bg-tile"
        >
          Bought it
        </SubmitButton>
      </form>
    </li>
  );
}
