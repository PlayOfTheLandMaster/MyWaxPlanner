"use client";

import { createContext, useCallback, useContext, type ReactNode } from "react";
import { sayFor } from "@/lib/shop/words";

const IsShop = createContext(false);

/** Tells the screens inside it whether this account is a shop. Set once, in the (app) layout. */
export function ShopWords({ shop, children }: { shop: boolean; children: ReactNode }) {
  return <IsShop.Provider value={shop}>{children}</IsShop.Provider>;
}

export const useIsShop = () => useContext(IsShop);

/** Says "customer" to a shop, for a client component (loadSay, for a server one). */
export function useSay() {
  const shop = useIsShop();
  return useCallback((text: string) => sayFor(shop, text), [shop]);
}
