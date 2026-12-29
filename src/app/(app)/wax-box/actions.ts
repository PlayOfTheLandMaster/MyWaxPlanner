"use server";

import { redirect } from "next/navigation";
import { refresh, revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { checkWax, ensureBrand, formRecord, isAmount, productColumns, putWaxInBox, sameNamed } from "@/lib/wax-box/create";
import { readIronTemp, readSnowRange } from "@/lib/wax-box/snow-range";
import { pickedIds } from "@/lib/wax-box/picked";
import { readBoxName } from "@/lib/wax-box/boxes";
import { redirectIfRefused } from "@/lib/plans/load";
import { boxHref } from "@/lib/wax-box/quick";

export type WaxFormState = { error?: string };

async function signedIn() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  return { supabase, userId: data.user.id };
}


/**
 * Adds one wax to the signed-in user's box. If the brand or the wax is new, it
 * is saved as the user's own (created_by = them) so it can be found next time;
 * only they can see it. Row Level Security enforces all of that again.
 */
export async function addWax(_prev: WaxFormState, formData: FormData): Promise<WaxFormState> {
  const { supabase, userId } = await signedIn();
  const record = formRecord(formData);

  const amount = record.amount_left || "full";
  if (!isAmount(amount)) return { error: "Choose how much is left." };

  const notes = (record.notes ?? "").trim() || null;
  // The photo picked on the form, already uploaded to the owner's "new" folder.
  const photo = String(formData.get("photo_path") ?? "");
  const photo_path = photo.startsWith(`${userId}/new/`) && !photo.includes("..") ? photo : null;
  const result = await putWaxInBox(supabase, userId, record, { amount_left: amount, notes, photo_path });
  if ("error" in result) return { error: result.error };
  if (result.already) return { error: `${record.brand} ${record.name} is already in your wax box.` };

  redirect(`/wax-box?added=${result.boxId}`);
}

/**
 * Puts every wax ticked on the shared list into the box in one go (the
 * workflow review: setup was one round trip per wax). A wax already in the
 * box is left as it is; the box then marks every one that was ticked.
 */
export async function addKnownWaxes(formData: FormData) {
  const ids = pickedIds(formData.getAll("product"));
  if (ids.length === 0) redirect("/wax-box/add");
  const { supabase, userId } = await signedIn();
  const { error } = await supabase
    .from("user_products")
    .upsert(
      ids.map((id) => ({ user_id: userId, product_id: id, amount_left: "full" })),
      { onConflict: "user_id,product_id", ignoreDuplicates: true },
    );
  redirectIfRefused(error);
  if (error) throw new Error(`Could not add them to your wax box: ${error.message}`);
  const { data, error: readError } = await supabase.from("user_products").select("id").in("product_id", ids);
  if (readError || !data?.length) redirect("/wax-box");
  redirect(`/wax-box?${data.map((r) => `added=${r.id}`).join("&")}`);
}

/**
 * Quick add on Wax box (layout 4): one tap on a shared-list wax puts it in the
 * box, and into the named box that is open, if one is. A wax already owned
 * keeps its row (amount, notes, photo); only the named box is added.
 */
export async function quickAddWax(formData: FormData) {
  const [productId] = pickedIds([formData.get("product")]);
  const [boxId] = pickedIds([formData.get("box")]);
  const q = String(formData.get("q") ?? "").slice(0, 100);
  if (!productId) redirect(boxHref({ q, box: boxId }));
  const { supabase, userId } = await signedIn();
  const { error } = await supabase
    .from("user_products")
    .upsert({ user_id: userId, product_id: productId, amount_left: "full" }, { onConflict: "user_id,product_id", ignoreDuplicates: true });
  redirectIfRefused(error);
  if (error) throw new Error(`Could not add it to your wax box: ${error.message}`);
  const { data: row, error: readError } = await supabase.from("user_products").select("id").eq("product_id", productId).maybeSingle();
  if (readError || !row) throw new Error(`Could not add it to your wax box: ${readError?.message ?? "it is not there"}`);
  if (boxId) {
    const { data, error: boxError } = await supabase
      .from("wax_box_items")
      .insert({ box_id: boxId, user_product_id: row.id })
      .select("box_id");
    // Already in the box (a second tap) is not a failure; a box RLS refused or deleted is.
    if (boxError && boxError.code !== "23505") throw new Error(`Added to your wax box, but not to the named box: ${boxError.message}`);
    if (!boxError && !data?.length) throw new Error("Added to your wax box, but the named box is no longer there.");
  }
  revalidatePath("/wax-box");
  redirect(boxHref({ q, box: boxId, added: [row.id] }));
}

/**
 * Edits a wax the user typed in, and its amount and notes. A shared catalogue
 * wax cannot be edited (RLS would refuse it too); only its amount and notes,
 * which are the user's own, can change — see setAmount and saveNotes.
 */
export async function updateWax(boxId: string, _prev: WaxFormState, formData: FormData): Promise<WaxFormState> {
  const { supabase, userId } = await signedIn();
  const record = formRecord(formData);

  const { data: box, error: boxError } = await supabase
    .from("user_products")
    .select("id, product:products!inner (id, created_by)")
    .eq("id", boxId)
    .maybeSingle();
  if (boxError) return { error: `Could not read the wax: ${boxError.message}` };
  if (!box) return { error: "That wax is no longer in your wax box." };
  const product = box.product as unknown as { id: string; created_by: string | null };
  if (product.created_by !== userId) {
    return { error: "This wax comes from the shared catalogue, so its details can't be changed here." };
  }

  const amount = record.amount_left || "full";
  if (!isAmount(amount)) return { error: "Choose how much is left." };

  const wax = await checkWax(supabase, record);
  if (wax.error !== undefined) return { error: wax.error };

  const brand = await ensureBrand(supabase, userId, wax);
  if ("error" in brand) return { error: brand.error };

  const clash = (await sameNamed(supabase, brand.id, wax.row.name)).find((p) => p.id !== product.id);
  if (clash) return { error: `You already have a wax called ${wax.row.brand} ${wax.row.name}.` };

  const { error: productError } = await supabase
    .from("products")
    .update({ ...productColumns(wax.row), brand_id: brand.id })
    .eq("id", product.id);
  if (productError) return { error: `Could not save the wax: ${productError.message}` };

  const { error: updateError } = await supabase
    .from("user_products")
    .update({ amount_left: amount, notes: (record.notes ?? "").trim() || null })
    .eq("id", boxId);
  if (updateError) return { error: `Could not save the amount and notes: ${updateError.message}` };

  redirect(`/wax-box/${boxId}`);
}

export async function setAmount(boxId: string, formData: FormData) {
  const { supabase } = await signedIn();
  const amount = formData.get("amount_left");
  if (!isAmount(amount)) return;
  // A refused update is not an error, only no rows (CLAUDE.md), so count them:
  // a tap that quietly changed nothing looked like a button that did not work.
  // Thrown, it reaches the error screen, which says so and offers Try again.
  const { data, error } = await supabase.from("user_products").update({ amount_left: amount }).eq("id", boxId).select("id");
  if (error) throw new Error(`Could not save how much is left: ${error.message}`);
  if (!data?.length) throw new Error("Could not save how much is left: that wax is no longer in your wax box.");
  refresh();
}

// Discontinued: the maker no longer sells it (the owner's word). A mark only:
// the wax is still suggested while there is some left.
export async function setDiscontinued(boxId: string, formData: FormData) {
  const { supabase } = await signedIn();
  const discontinued = formData.get("discontinued") === "1";
  const { data, error } = await supabase.from("user_products").update({ discontinued }).eq("id", boxId).select("id");
  if (error) throw new Error(`Could not save Discontinued: ${error.message}`);
  if (!data?.length) throw new Error("Could not save Discontinued: that wax is no longer in your wax box.");
  refresh();
}

export async function saveNotes(boxId: string, _prev: WaxFormState, formData: FormData): Promise<WaxFormState> {
  const { supabase } = await signedIn();
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const { error } = await supabase.from("user_products").update({ notes }).eq("id", boxId);
  if (error) return { error: `Could not save the notes: ${error.message}` };
  // "Save and return to my wax box": the photo saves when it is picked, so
  // saving the notes is all that is left before going back to the box.
  if (formData.get("then") === "box") {
    revalidatePath("/wax-box");
    redirect("/wax-box");
  }
  refresh();
  return {};
}

/**
 * Takes a wax out of the box. The wax itself is kept (the user's own stays
 * findable in Add a wax's search), and history that used it
 * keeps its record.
 */
export async function removeFromBox(boxId: string) {
  const { supabase } = await signedIn();
  // Its photo goes too: nothing else points at it.
  const { data: row } = await supabase.from("user_products").select("photo_path").eq("id", boxId).maybeSingle();
  await supabase.from("user_products").delete().eq("id", boxId);
  if (row?.photo_path) await supabase.storage.from("wax-photos").remove([row.photo_path as string]);
  redirect("/wax-box");
}

/**
 * Records a wax's photo (a key the browser has just uploaded to wax-photos),
 * or clears it with null, and removes the photo it replaces. Row Level
 * Security and the column's check keep both to the owner's own box and
 * folder. Returns an error message, or null.
 */
export async function setWaxPhoto(boxId: string, path: string | null): Promise<string | null> {
  const { supabase, userId } = await signedIn();
  if (path !== null && !path.startsWith(`${userId}/${boxId}/`)) return "That photo is not in your folder.";
  const { data: row, error } = await supabase.from("user_products").select("photo_path").eq("id", boxId).maybeSingle();
  if (error || !row) return "That wax is no longer in your box.";
  const { error: saveError } = await supabase.from("user_products").update({ photo_path: path }).eq("id", boxId);
  if (saveError) return `Could not save the photo: ${saveError.message}`;
  if (row.photo_path && row.photo_path !== path) await supabase.storage.from("wax-photos").remove([row.photo_path as string]);
  revalidatePath("/wax-box");
  refresh();
  return null;
}

/**
 * Sets or clears a shared wax's picture for everyone (admins only). The
 * database function set_catalogue_photo is the gate: it refuses anyone not in
 * app_admins, a wax that is not shared and a picture outside the wax's folder.
 * The picture it replaces is removed from the bucket.
 */
export async function setCataloguePhoto(productId: string, path: string | null): Promise<string | null> {
  const { supabase } = await signedIn();
  const { data: replaced, error } = await supabase.rpc("set_catalogue_photo", { p_product: productId, p_path: path });
  if (error) return error.message;
  if (typeof replaced === "string" && replaced && replaced !== path) await supabase.storage.from("catalogue-photos").remove([replaced]);
  revalidatePath("/wax-box");
  refresh();
  return null;
}

/**
 * Saves the skier's own snow range for a wax (user_snow_ranges), so plans can
 * compare it with the snow. The shared catalogue row is never changed; Row
 * Level Security keeps the range to this skier and to waxes they can see.
 */
export async function saveSnowRange(productId: string, _prev: WaxFormState, formData: FormData): Promise<WaxFormState> {
  const { supabase, userId } = await signedIn();
  const { range, error } = readSnowRange(formData);
  if (error !== undefined) return { error };
  const { error: saveError } = await supabase
    .from("user_snow_ranges")
    .upsert({ user_id: userId, product_id: productId, ...range }, { onConflict: "user_id,product_id" });
  if (saveError) return { error: `Could not save the snow range: ${saveError.message}` };
  refresh();
  return {};
}

/** Removes the skier's own snow range for a wax; the wax goes back to having none. Their iron temperature stays. */
export async function clearSnowRange(productId: string) {
  const { supabase } = await signedIn();
  await supabase
    .from("user_snow_ranges")
    .update({ temp_min_c: null, temp_max_c: null, old_temp_min_c: null, old_temp_max_c: null })
    .eq("product_id", productId);
  await removeEmptyRange(supabase, productId);
  refresh();
}

/** A row with nothing left in it goes, so "Remove" leaves no trace. */
async function removeEmptyRange(supabase: SupabaseClient, productId: string) {
  await supabase
    .from("user_snow_ranges")
    .delete()
    .eq("product_id", productId)
    .is("temp_min_c", null)
    .is("temp_max_c", null)
    .is("old_temp_min_c", null)
    .is("old_temp_max_c", null)
    .is("iron_temp_c", null);
}

/**
 * Saves the skier's own iron temperature for a shared wax the maker gives
 * none for (user_snow_ranges.iron_temp_c). Plans use it.
 * Blank clears it. The snow range in the same row is left as it was.
 */
export async function saveIronTemp(productId: string, _prev: WaxFormState, formData: FormData): Promise<WaxFormState> {
  const { supabase, userId } = await signedIn();
  const { iron, error } = readIronTemp(formData);
  if (error !== undefined) return { error };
  const { error: saveError } = await supabase
    .from("user_snow_ranges")
    .upsert({ user_id: userId, product_id: productId, iron_temp_c: iron }, { onConflict: "user_id,product_id" });
  if (saveError) return { error: `Could not save the iron temperature: ${saveError.message}` };
  if (iron === null) await removeEmptyRange(supabase, productId);
  refresh();
  return {};
}

// Named wax boxes (the enhancement batch, item 4). A box holds no waxes of its
// own: wax_box_items points at rows of the wax box, so a wax taken out of the
// box leaves every named box with it (on delete cascade).

export type BoxNameState = { error?: string; done?: number };

export async function createWaxBox(_prev: BoxNameState, formData: FormData): Promise<BoxNameState> {
  const { supabase } = await signedIn();
  const read = readBoxName(formData.get("name"));
  if ("error" in read) return { error: read.error };
  const { error } = await supabase.from("wax_boxes").insert({ name: read.name });
  if (error) return { error: error.code === "23505" ? "You already have a box with that name." : `Could not add the box: ${error.message}` };
  refresh();
  return { done: Date.now() };
}

export async function renameWaxBox(id: string, _prev: BoxNameState, formData: FormData): Promise<BoxNameState> {
  const { supabase } = await signedIn();
  const read = readBoxName(formData.get("name"));
  if ("error" in read) return { error: read.error };
  const { data, error } = await supabase.from("wax_boxes").update({ name: read.name }).eq("id", id).select("id");
  if (error) return { error: error.code === "23505" ? "You already have a box with that name." : `Could not rename the box: ${error.message}` };
  if (!data?.length) return { error: "That box is no longer there." };
  refresh();
  return { done: Date.now() };
}

/** Deletes a named box. Its waxes stay in the wax box; saved plans keep their waxes and lose only the box's name. */
export async function deleteWaxBox(id: string) {
  const { supabase } = await signedIn();
  const { data, error } = await supabase.from("wax_boxes").delete().eq("id", id).select("id");
  if (error) throw new Error(`Could not delete the box: ${error.message}`);
  if (!data?.length) throw new Error("Could not delete the box: it is no longer there.");
  refresh();
}

/** One "In boxes" tick on a wax's page: puts the wax in that named box, or takes it out. */
export async function toggleWaxBox(waxId: string, boxId: string, formData: FormData) {
  const { supabase } = await signedIn();
  const put = formData.get("in") === "1";
  const { data, error } = put
    ? await supabase.from("wax_box_items").insert({ box_id: boxId, user_product_id: waxId }).select("box_id")
    : await supabase.from("wax_box_items").delete().eq("box_id", boxId).eq("user_product_id", waxId).select("box_id");
  // A second tap that arrives after the first (already in) is not a failure.
  if (error && error.code !== "23505") throw new Error(`Could not save the box: ${error.message}`);
  if (!error && put && !data?.length) throw new Error("Could not save the box: it is no longer there.");
  refresh();
}
