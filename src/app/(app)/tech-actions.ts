"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { readerTimeZone } from "@/lib/reader-zone";
import { loadShop } from "@/lib/shop/load";
import { TECH_COOKIE, techValue } from "@/lib/shop/tech";
import { createClient } from "@/lib/supabase/server";
import { dayIn } from "@/lib/venues/today";

/** Who is waxing, on this device until the day ends; null for nobody. */
export async function pickTech(id: string | null): Promise<{ error?: string }> {
  const jar = await cookies();
  if (id === null) {
    jar.delete(TECH_COOKIE);
    refresh();
    return {};
  }
  const shop = await loadShop();
  if (!shop?.org) return { error: "Sign in to your shop's account again." };
  const { data, error } = await (await createClient()).from("organization_staff").select("id").eq("id", id).eq("organization_id", shop.org.id).maybeSingle();
  if (error) return { error: "The tech was not changed. Check the connection and try again." };
  if (!data) return { error: "They are no longer on the staff list." };
  // Longer than a day, as the day is the shop's own: readTech decides when it is over.
  jar.set(TECH_COOKIE, techValue(dayIn(new Date(), await readerTimeZone()), shop.org.id, id), { path: "/", maxAge: 60 * 60 * 48, httpOnly: true, sameSite: "lax" });
  refresh();
  return {};
}
