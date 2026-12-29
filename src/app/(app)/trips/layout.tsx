import type { ReactNode } from "react";
import { NotForShops } from "@/components/shop/not-for-shops";

export default function Layout({ children }: { children: ReactNode }) {
  return <NotForShops>{children}</NotForShops>;
}
