import "server-only";
import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/auth/current-user";
import { loadSkiers, skierPhotoUrls, type Skier } from "./load";
import { displayName } from "@/lib/profile/name";
import { readStyle, type WaxingStyle } from "@/lib/profile/style";
import { seasonStart } from "@/lib/history/filters";
import { loadShop } from "@/lib/shop/load";
import { fullName } from "@/lib/labels/shop-jobs";

// The skier being waxed for, picked on Today. Other screens start with that
// skier chosen; each can still look at someone else for the moment.

export type SkierContext = {
  /** The account's skiers, A–Z; a shop's by whole name (two customers may both be "Anna B."). Empty means the account only waxes its own skis. */
  skiers: Skier[];
  /** The picked skier, or null for the account holder ("Me"). */
  current: Skier | null;
  /** "me" or the skier's id, the value filters and pull-downs use. */
  key: string;
  /** Whose sessions a list starts with: the picked skier, everyone for a shop, nothing to choose with no skiers. */
  listKey: string | undefined;
  /** The account holder's own name ("Finn P."), shown where the app once said "Me"; a shop's name, for a shop. */
  me: string;
  /** A short-lived link to the account holder's photo (a shop's logo), or null (a person's outline is drawn). */
  mePhoto: string | null;
  /** How the account holder waxes; null when not chosen yet (treated as guided). */
  style: WaxingStyle | null;
  /** The month (1–12) the account's ski season starts in; a season runs 12 months from it. */
  seasonStart: number;
};

/**
 * Read once per request, however many parts of the page ask. A signed-out
 * visitor is sent to /login before the skier list or profile is asked for:
 * pages render beside the (app) layout, not after its check, so this cannot
 * rely on it. (The proxy normally redirects first; this is the second line.)
 */
export const loadSkierContext = cache(async (): Promise<SkierContext> => {
  if (!(await currentUser())) redirect("/login");
  const supabase = await createClient();
  const [shop, loaded, profile] = await Promise.all([
    loadShop(),
    loadSkiers(supabase),
    supabase.from("profiles").select("current_skier_id, first_name, last_initial, waxing_style, season_start_month, photo_path").maybeSingle(),
  ]);
  const mePath = (profile.data?.photo_path as string | null) ?? null;
  // Small copies: these pictures are at most 70 px across (SkierAvatar), twice that for sharp screens.
  const urls = await skierPhotoUrls(supabase, [mePath, ...loaded.map((k) => k.photo_path)], 160);
  const skiers = loaded.map((k) => ({ ...k, name: shop ? fullName(k, k.name) : k.name, photo_url: k.photo_path ? (urls.get(k.photo_path) ?? null) : null }));
  if (shop) skiers.sort((a, b) => a.name.localeCompare(b.name));
  const mePhoto = shop ? shop.icon : mePath ? (urls.get(mePath) ?? null) : null;
  const id = (profile.data?.current_skier_id as string | null) ?? null;
  const current = skiers.find((k) => k.id === id) ?? null;
  const me = shop ? (shop.org?.name ?? "Your shop") : displayName(profile.data?.first_name as string | null, profile.data?.last_initial as string | null);
  const key = current?.id ?? "me";
  return {
    skiers,
    current,
    key,
    listKey: shop ? "all" : skiers.length > 0 ? key : undefined,
    me,
    mePhoto,
    // A shop always picks its own waxes (the owner's request).
    style: shop ? "expert" : readStyle(profile.data?.waxing_style),
    seasonStart: seasonStart(profile.data?.season_start_month),
  };
});

/** A skier's name as this account's screens show it: the context's, else the one read with the row. */
export const shownIn = (who: SkierContext, id: string | null | undefined, name: string | null | undefined) => who.skiers.find((k) => k.id === id)?.name ?? name ?? null;

/**
 * A new session with no skis chosen has no pair to say whose it is; it is
 * for the current skier. (With skis, the database takes the pair's owner.)
 */
export async function claimForCurrentSkier(supabase: SupabaseClient, sessionId: string) {
  const { current } = await loadSkierContext();
  if (!current) return;
  await supabase.from("wax_sessions").update({ skier_id: current.id }).eq("id", sessionId).is("ski_id", null);
}
