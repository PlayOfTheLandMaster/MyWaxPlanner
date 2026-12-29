import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { btnLink, pageMain } from "@/components/ui";
import { customersHref, loadShop } from "@/lib/shop/load";

/** Team and its trips are switched off for a shop (the owner's request): a bookmark says so rather than opening them. */
export function NotForShops({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Guard>{children}</Guard>
    </Suspense>
  );
}

async function Guard({ children }: { children: ReactNode }) {
  const shop = await loadShop();
  if (!shop) return children;
  return (
    <main className={pageMain}>
      <h1 className="text-2xl font-bold">Team is not part of a shop account</h1>
      <p>Everyone you wax for is under Customers.</p>
      <Link href={customersHref(shop)} className={`${btnLink} self-start`}>
        Open Customers
      </Link>
    </main>
  );
}
