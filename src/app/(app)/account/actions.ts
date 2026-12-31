"use server";

import { loadShop } from "@/lib/shop/load";
import { readWaxesFor } from "@/lib/profile/waxes-for";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { readBody } from "@/lib/skiers/body";
import { readName } from "@/lib/profile/name";
import { readStyle, type WaxingStyle } from "@/lib/profile/style";
import { seasonStart } from "@/lib/history/filters";
import { storedFeedbackLink } from "@/lib/app-feedback/link";
import { safeBack } from "@/lib/nav/trail";

export type SettingsState = { error?: string; saved?: boolean };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function saveSettings(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  const home = String(form.get("home_venue_id") ?? "");
  const mode = form.get("default_mode") === "race" ? "race" : "recreational";
  const shop = await loadShop();
  const season_start_month = seasonStart(form.get("season_start_month"));
  // A shop's form asks none of these (settings-form.tsx): what it does not ask is left as it was.
  const name = form.has("first_name") ? readName(form) : null;
  if (name && "error" in name) return { error: name.error };
  const body = form.has("first_name") ? readBody(form) : null;
  if (body && "error" in body) return { error: body.error };
  const { error } = await supabase
    .from("profiles")
    .update({
      ...(form.has("home_venue_id") ? { home_venue_id: UUID.test(home) ? home : null } : {}),
      ...(form.has("default_mode") ? { default_mode: mode } : {}),
      season_start_month,
      // A tick box sends "on" when ticked and nothing at all when not.
      hide_discontinued: form.get("hide_discontinued") === "on",
      fluoro_free_only: form.get("fluoro_free_only") === "on",
      ...(shop ? {} : { other_brands: form.get("other_brands") === "on" }),
      feedback_link: storedFeedbackLink(form.get("feedback_link") === "on"),
      // Only when one was picked: an older account that never answered stays unanswered.
      ...(readWaxesFor(form.get("waxes_for")) ? { waxes_for: readWaxesFor(form.get("waxes_for")) } : {}),
      ...name,
      ...body,
    })
    .eq("id", data.user.id);
  if (error) return { error: `Could not save: ${error.message}` };
  revalidatePath("/", "layout");
  // Back to the page Account was opened from (the owner's request), else Today.
  redirect(safeBack(form.get("back"), "/account"));
}

/** "How you wax": guided or expert. One tap, saved at once, on Account and by the pill on Today. */
export async function setWaxingStyle(style: WaxingStyle) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  if (!readStyle(style)) return;
  const { data: saved, error } = await supabase.from("profiles").update({ waxing_style: style }).eq("id", data.user.id).select("id");
  // A switch that did not save must not look like a tap that missed.
  if (error || !saved?.length) throw new Error(`Could not change how you wax: ${error?.message ?? "no profile was updated"}`);
  revalidatePath("/");
  revalidatePath("/account");
}
