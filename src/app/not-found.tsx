import type { Metadata } from "next";
import { NotFoundScreen } from "@/components/not-found-screen";

export const metadata: Metadata = { title: "Not found · My Wax Planner" };

// An address that matches no screen at all.
export default function NotFound() {
  return <NotFoundScreen />;
}
