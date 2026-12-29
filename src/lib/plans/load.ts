import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/auth/current-user";
import { isPlanRefusal, readMyPlan, type MyPlan } from "./limits";

/**
 * The signed-in person's trial, or null with no limits; read once per request
 * (the layout and a page may both ask). A failed read shows nothing: the
 * database still refuses, with its own words.
 */
export const loadMyPlan = cache(async (): Promise<MyPlan | null> => {
  if (!(await currentUser())) return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("my_plan");
  return readMyPlan(data);
});

/**
 * For a button with no place to show a reason: a save refused by the plan goes
 * to Your plan, which says why, rather than to the error screen.
 */
export function redirectIfRefused(error: { code?: string } | null | undefined): void {
  if (isPlanRefusal(error)) redirect("/account/plan?refused=1");
}
