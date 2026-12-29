import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SkierAvatar } from "@/components/skier-avatar";
import { panel } from "@/components/fold";
import { Row } from "@/components/row";
import { mainBtn } from "@/components/ui";
import { customersHref, type Shop } from "@/lib/shop/load";

/**
 * Today for a shop (the owner's request, 29 December 2026): who it is, and
 * Record a wax job. No location, weather, day or mode: a shop does not know
 * where or when its customers will ski, and always picks its own waxes.
 */
export async function ShopToday({ shop, supabase }: { shop: Shop; supabase: SupabaseClient }) {
  const waxes = await supabase.from("user_products").select("id", { count: "exact", head: true });
  const todo = [
    !shop.org && { href: customersHref(shop), title: "Add your shop", detail: "Its name, and your website if you have one" },
    shop.org && !shop.logo && { href: `${customersHref(shop)}?edit=1`, title: "Add your logo", detail: "Shown here, and on your ski labels" },
    // A failed count reads as nothing to do, rather than asking for waxes already added.
    waxes.count === 0 && { href: "/wax-box/add", title: "Add the waxes you use", detail: "They are then one tap away on every wax job" },
  ].filter((t) => t !== false && t !== null);
  return (
    <>
      <div className="flex items-center gap-2 text-sm">
        <span className="shrink-0 whitespace-nowrap text-muted">Waxing for</span>
        <SkierAvatar name="" photo={shop.icon} size="md" named />
        <span className="font-display min-w-0 text-xl font-semibold wrap-anywhere">{shop.org?.name ?? "Your shop"}</span>
      </div>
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
      {shop.org && (
        <Link href="/history/new?record=1" className={mainBtn}>
          Record a wax job
        </Link>
      )}
    </>
  );
}
