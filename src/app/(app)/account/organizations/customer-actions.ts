"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { idTaken } from "@/lib/shop/customer-id";
import { createClient } from "@/lib/supabase/server";
import { readNumber } from "@/lib/labels/shop-jobs";
import { nameKey, uniqueName } from "@/lib/skiers/rows";

export type CustomerFormState = { error?: string; done?: string };

async function signedIn() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  return { supabase, userId: data.user.id };
}

const typed = (form: FormData, key: string, max: number) => String(form.get(key) ?? "").trim().replace(/\s+/g, " ").slice(0, max);

/** A new customer: a skier on the account, in the shop, with the shop's own number for them. */
async function createCustomer(supabase: SupabaseClient, userId: string, shopId: string, form: FormData): Promise<{ error: string } | { id: string; name: string }> {
  const first = typed(form, "first_name", 40);
  const last = typed(form, "last_name", 60);
  if (!first) return { error: "Add their first name." };
  if (!/\p{L}/u.test(last)) return { error: "Add their last name. An initial will do." };
  const id = readNumber(form.get("customer_id"), "Customer ID");
  if ("error" in id) return { error: id.error };
  const taken = id.value ? await idTaken(supabase, shopId, id.value) : null;
  if (taken) return { error: taken };
  const { data: names, error } = await supabase.from("skiers").select("name");
  if (error) return { error: `Could not read your customers: ${error.message}` };
  // Two Anna Bergs are two customers: the second is shown with more of the last name, or a number.
  const name = uniqueName(first, last, new Set((names ?? []).map((k) => nameKey(k.name as string))));
  const made = await supabase.from("skiers").insert({ user_id: userId, name, first_name: first, last_name: last }).select("id").single();
  if (made.error) return { error: made.error.code === "WX001" ? made.error.message : `Could not add: ${made.error.message}` };
  const joined = await supabase.from("skier_organizations").insert({ skier_id: made.data.id, organization_id: shopId, customer_id: id.value });
  if (joined.error) {
    // Nobody half added: they would be on the account and in no list of the shop's.
    await supabase.from("skiers").delete().eq("id", made.data.id);
    return { error: `Could not add: ${joined.error.message}` };
  }
  revalidatePath("/", "layout");
  return { id: made.data.id as string, name };
}

export async function addCustomer(shopId: string, _prev: CustomerFormState, form: FormData): Promise<CustomerFormState> {
  const { supabase, userId } = await signedIn();
  const r = await createCustomer(supabase, userId, shopId, form);
  return "error" in r ? { error: r.error } : { done: `${r.name} is added. Tap their name to add skis, or add the next.` };
}

/** A new customer at the start of a wax job, which then carries on with them; `from` is the wax job being repeated, if any. */
export async function addCustomerAndWax(shopId: string, transaction: string, from: string, _prev: CustomerFormState, form: FormData): Promise<CustomerFormState> {
  const { supabase, userId } = await signedIn();
  const r = await createCustomer(supabase, userId, shopId, form);
  if ("error" in r) return { error: r.error };
  redirect(`/history/new?${new URLSearchParams({ record: "1", customer: r.id, tx: transaction, ...(from && { from }) })}`);
}

/** Changes a customer's ID; empty clears it. */
export async function saveCustomerId(shopId: string, skierId: string, _prev: CustomerFormState, form: FormData): Promise<CustomerFormState> {
  const { supabase } = await signedIn();
  const id = readNumber(form.get("customer_id"), "Customer ID");
  if ("error" in id) return { error: id.error };
  const taken = id.value ? await idTaken(supabase, shopId, id.value, skierId) : null;
  if (taken) return { error: taken };
  // An update RLS refuses is no error, so a row must come back.
  const { data, error } = await supabase
    .from("skier_organizations")
    .update({ customer_id: id.value })
    .eq("organization_id", shopId)
    .eq("skier_id", skierId)
    .select("skier_id");
  if (error || !data?.length) return { error: "Could not save. Reload the page and try again." };
  revalidatePath("/account", "layout");
  return { done: "Saved." };
}
