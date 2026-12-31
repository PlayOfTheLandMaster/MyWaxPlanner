import type { ReactNode } from "react";
import { NotForShops } from "@/components/shop/not-for-shops";

export default function ToolsLayout({ children }: { children: ReactNode }) {
  return (
    <NotForShops
      says={{ title: "Tools is not part of a shop account", text: "Tools are used in waxing plans, which a shop account does not make.", href: "/wax-box", label: "Open Wax box" }}
    >
      {children}
    </NotForShops>
  );
}
