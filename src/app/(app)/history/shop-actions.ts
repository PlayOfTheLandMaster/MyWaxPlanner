"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { readSession } from "@/lib/history/input";
import { readNumber } from "@/lib/labels/shop-jobs";
import { readInitials } from "@/lib/labels/view";
import { readerTimeZone } from "@/lib/reader-zone";
import { loadShop } from "@/lib/shop/load";
import { idTaken } from "@/lib/shop/customer-id";
import { readExpected, suggestionFor, type LayerSuggestion } from "@/lib/shop/wax-job";
import { buildRecommendation, loadSkis } from "@/lib/recommend/load";
import { guessSnowType } from "@/lib/weather/snow";
import type { SessionFormState } from "./actions";

/**
 * A shop's wax job (step 2 of shop accounts, CLAUDE.md): for one customer's
 * pair, with no day, place or rating, as a shop knows none of them. Saved, it
 * is finished ("completed", so it leaves the Sessions tab at once), and the
 * page it opens prints the label. Save for later keeps it on Sessions, waxed by
 * nobody yet: skis come in before they are waxed.
 */
export async function saveShopJob(id: string | null, _prev: SessionFormState, form: FormData): Promise<SessionFormState> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  const shop = await loadShop();
  if (!shop?.org) return { error: "Add your shop first, under Customers." };
  const later = form.get("unfinished") === "1";

  if (!form.get("ski_id")) return { error: "Choose the skis, or add them, first." };
  const { payload, error } = readSession(form);
  if (error !== undefined) return { error };
  const transaction = readNumber(form.get("transaction_no"), "Transaction number");
  if ("error" in transaction) return { error: transaction.error };
  const expected = readExpected(form.get("expected_temp_c"));
  if ("error" in expected) return { error: expected.error };
  if (!later && payload.layers.length === 0) return { error: "Choose at least one wax under What went on the skis." };

  // Always somebody's pair, and a customer of this shop's: a job on nobody could never be found again.
  const skiId = payload.session.ski_id as string | null;
  if (!skiId) return { error: "Choose the skis, or add them, first." };
  const { data: ski } = await supabase.from("skis").select("skier_id, skier:skiers (name, first_name, last_name)").eq("id", skiId).maybeSingle();
  const skierId = (ski?.skier_id as string | null) ?? null;
  const place = skierId
    ? await supabase.from("skier_organizations").select("customer_id").eq("organization_id", shop.org.id).eq("skier_id", skierId).maybeSingle()
    : null;
  if (place?.error) return { error: `Could not check the customer: ${place.error.message}` };
  if (!skierId || !place?.data) return { error: "Those skis are not one of your customers'. Start again from Today." };

  // A number typed at the start for a customer who had none: kept, never written over one they have.
  const given = readNumber(form.get("new_customer_id"), "Customer ID");
  if ("error" in given) return { error: given.error };
  if (given.value && !place.data.customer_id) {
    const taken = await idTaken(supabase, shop.org.id, given.value, skierId);
    if (taken) return { error: taken };
    const { error: idError } = await supabase.from("skier_organizations").update({ customer_id: given.value }).eq("organization_id", shop.org.id).eq("skier_id", skierId);
    if (idError) return { error: `Could not save the Customer ID: ${idError.message}` };
  }

  const { data: saved, error: saveError } = await supabase.rpc("save_wax_session", {
    p_id: id,
    p_session: { ...payload.session, venue_id: null, new_venue_name: null, status: later ? "planned" : "completed" },
    p_actual: null,
    p_layers: payload.layers,
  });
  if (saveError) {
    if (saveError.code === "P0002") return { error: "That wax job has been deleted." };
    return { error: `Could not save the wax job: ${saveError.message}` };
  }
  const jobId = saved as string;
  // save_wax_session() knows none of these. An update RLS refuses is no error, so a row must come back.
  const { data: row, error: rowError } = await supabase
    .from("wax_sessions")
    .update({
      awaiting_ski: true,
      waxed_at: later ? null : payload.session.occurred_at,
      transaction_no: transaction.value,
      expected_temp_c: expected.value,
      hot_box: form.get("hot_box") === "on",
    })
    .eq("id", jobId)
    .select("id");
  if (rowError || !row?.length) {
    // A new one half saved would be saved twice by the next tap.
    if (!id) await supabase.from("wax_sessions").delete().eq("id", jobId);
    return { error: `Could not save the wax job${rowError ? `: ${rowError.message}` : ""}. Try again.` };
  }
  // Rated while this form was open: the customer's answer stays the job's rating.
  if (id) {
    const { data: rated } = await supabase.from("label_ratings").select("glide, grip").eq("session_id", jobId).maybeSingle();
    if (rated) await supabase.from("wax_sessions").update({ glide_rating: rated.glide, grip_rating: rated.grip }).eq("id", jobId).is("glide_rating", null);
  }
  revalidatePath("/plan");
  revalidatePath("/history");
  if (later) redirect("/plan?saved=unfinished");

  // The label is made with it, so the next page only prints. Refused or already there, that page says so itself.
  if (shop.labels) {
    const k = ski!.skier as unknown as { name: string; first_name: string | null; last_name: string | null } | null;
    const initials = readInitials(k?.first_name && k.last_name ? `${k.first_name} ${k.last_name}` : (k?.name ?? ""));
    if (initials) await supabase.from("ski_labels").insert({ session_id: jobId, organization_id: shop.org.id, initials, time_zone: await readerTimeZone() });
  }
  redirect(`/session/${jobId}?saved=shop`);
}

/**
 * One layer's Suggest: the planner's own answer for that layer at the expected
 * temperature, from the shop's wax box. The air is all a shop can guess at, so
 * the snow is taken as that or 0 °C and marked estimated, and waxes are matched
 * on their air range, as for anyone who has not measured the snow.
 */
export async function suggestForLayer(q: { skiId: string; technique: string; mode: string; expected: string; zone: string; role: string }): Promise<LayerSuggestion> {
  const none = (note: string): LayerSuggestion => ({ waxId: null, note });
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return none("You are signed out. Sign in again; this wax job stays on this device.");
  const t = readExpected(q.expected);
  if ("error" in t) return none(t.error);
  if (t.value === null) return none("Fill in Expected temperature first.");
  if (q.technique !== "classic" && q.technique !== "skate") return none("Choose the skis first.");
  const ski = (await loadSkis(supabase)).find((k) => k.id === q.skiId) ?? null;
  // Grip is chosen by the snow as well as the cold, so a grip layer takes the
  // app's own guess from the temperature alone, and the note says so.
  const snow_temp_c = Math.min(0, t.value);
  const grip = q.zone === "grip";
  const snow_type = grip ? guessSnowType({ newSnow24h: 0, fallingNow: false, maxTemp48h: t.value, snowTemp: snow_temp_c, rainedRecently: false }) : null;
  const { result } = await buildRecommendation(
    supabase,
    {
      id: "draft",
      observed_at: new Date().toISOString(),
      venue_id: null,
      venue: null,
      snow_temp_c,
      snow_temp_estimated: true,
      air_temp_c: t.value,
      air_rh_pct: null,
      air_humidity_band: null,
      snow_type,
      snow_humidity_band: null,
      new_snow_cm: null,
      notes: null,
    },
    {
      technique: q.technique,
      gripType: q.technique === "classic" ? (ski?.category ?? "waxable") : null,
      mode: q.mode === "race" ? "race" : "recreational",
      family: "any",
      ski,
    },
  );
  const role = q.role || (q.zone === "grip" ? "kick" : "temperature");
  const r = suggestionFor(
    result.layers.find((l) => l.role === role && l.zone === q.zone),
    t.value,
  );
  return r.waxId && snow_type ? { ...r, note: `${r.note} ${snow_type === "wet" ? "For wet snow." : "For settled winter snow."} Fresh or icy snow may need another.` } : r;
}
