import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { btnLink, pageMain } from "@/components/ui";
import { customersHref, loadShop } from "@/lib/shop/load";

type Says = { title: string; text: string; href: string; label: string };

/** Team, its trips and Tools are switched off for a shop (the owner's request): a bookmark says so rather than opening them. */
export function NotForShops({ children, says }: { children: ReactNode; /** Team's words without it. */ says?: Says }) {
  return (
    <Suspense fallback={null}>
      <Guard says={says}>{children}</Guard>
    </Suspense>
  );
}

async function Guard({ children, says }: { children: ReactNode; says?: Says }) {
  const shop = await loadShop();
  if (!shop) return children;
  const s = says ?? { title: "Team is not part of a shop account", text: "Everyone you wax for is under Customers.", href: customersHref(shop), label: "Open Customers" };
  return (
    <main className={pageMain}>
      <h1 className="text-2xl font-bold">{s.title}</h1>
      <p>{s.text}</p>
      <Link href={s.href} className={`${btnLink} self-start`}>
        {s.label}
      </Link>
    </main>
  );
}
