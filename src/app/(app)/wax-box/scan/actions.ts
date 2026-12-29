"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { pickedIds } from "@/lib/wax-box/picked";
import { redirectIfRefused } from "@/lib/plans/load";
import { readIronTemp } from "@/lib/wax-box/snow-range";

/**
 * Puts the waxes confirmed on the scan's screen into the box, as Add a wax's
 * ticks do, and saves any iron temperature typed beside one as the skier's own
 * (user_snow_ranges.iron_temp_c): the shared list keeps only makers' figures.
 * Each row sends its choice as pick-<n>; a skipped row sends "".
 */
export async function addScannedWaxes(formData: FormData) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  const userId = auth.user.id;

  const picks = [...formData.entries()].filter(([k]) => k.startsWith("pick-")).map(([, v]) => v);
  const ids = pickedIds(picks);
  if (ids.length === 0) redirect("/wax-box/scan?none=1");

  const { error } = await supabase
    .from("user_products")
    .upsert(
      ids.map((id) => ({ user_id: userId, product_id: id, amount_left: "full" })),
      { onConflict: "user_id,product_id", ignoreDuplicates: true },
    );
  redirectIfRefused(error);
  if (error) throw new Error(`Could not add them to your wax box: ${error.message}`);

  // Iron temperatures: only for a wax being added, and only a number the usual check accepts.
  for (const id of ids) {
    const one = new FormData();
    one.set("iron_temp_c", String(formData.get(`iron-${id}`) ?? ""));
    const { iron } = readIronTemp(one);
    if (iron === null || iron === undefined) continue;
    const { error: ironError } = await supabase
      .from("user_snow_ranges")
      .upsert({ user_id: userId, product_id: id, iron_temp_c: iron }, { onConflict: "user_id,product_id" });
    if (ironError) throw new Error(`Could not save the iron temperature: ${ironError.message}`);
  }

  const { data, error: readError } = await supabase.from("user_products").select("id").in("product_id", ids);
  if (readError || !data?.length) redirect("/wax-box");
  redirect(`/wax-box?${data.map((r) => `added=${r.id}`).join("&")}`);
}
