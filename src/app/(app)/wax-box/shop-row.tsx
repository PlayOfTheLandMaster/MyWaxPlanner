import Link from "next/link";
import { ThumbImg } from "@/components/thumb-img";
import { SubmitButton } from "@/components/submit-button";
import { CATEGORY_LABELS } from "@/lib/catalogue/labels";
import type { BoxRow } from "@/lib/wax-box/load";
import { rangeText } from "@/lib/wax-box/describe";
import { setAmount } from "./actions";

// A row of the Shopping list fold on Wax box (review item 22): the wax, and
// Bought it, which marks it Full so it leaves the list.
export function ShopRow({ row, photo }: { row: BoxRow; photo: string | null }) {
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
