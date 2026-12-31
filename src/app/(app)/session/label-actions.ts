"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { readerTimeZone } from "@/lib/reader-zone";
import { readInitials } from "@/lib/labels/view";
import { readNumber } from "@/lib/labels/shop-jobs";
import { idTaken } from "@/lib/shop/customer-id";
import { numberInUse } from "@/lib/shop/transaction-no";

export type LabelFormState = { error?: string; saved?: boolean; /** Another customer's Transaction number too: Use it anyway is offered. */ sameNumber?: string };

/** Makes the ski label for this wax job's pair (for the job alone when it names no pair), or changes its initials or privacy. The shop and the code never change, so a printed label keeps working. */
export async function saveLabel(sessionId: string, code: string | null, _prev: LabelFormState, form: FormData): Promise<LabelFormState> {
  const supabase = await createClient();
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) redirect("/login");
  const initials = readInitials(String(form.get("initials") ?? ""));
  if (!initials) return { error: "Enter the skier's initials, for example AS." };
  const organization_id = String(form.get("organization_id") ?? "");
  if (!code && !organization_id) return { error: "Choose the shop." };
  const row = { initials, wax_private: form.get("wax_private") === "on" };
  // An update RLS refuses is no error, so a row must come back.
  const { data: job } = code ? { data: null } : await supabase.from("wax_sessions").select("ski_id").eq("id", sessionId).maybeSingle();
  const { data, error } = code
    ? await supabase.from("ski_labels").update(row).eq("code", code).select("code")
    : await supabase.from("ski_labels").insert({ ...row, organization_id, ...(job?.ski_id ? { ski_id: job.ski_id } : { session_id: sessionId }), time_zone: await readerTimeZone() }).select("code");
  // 23505: made a moment ago by an earlier tap; the page then shows it.
  if (error && error.code !== "23505") return { error: error.code === "WX001" ? `Not saved: ${error.message}` : "Could not save the label. Reload the page and try again." };
  if (!error && !data?.length) return { error: "Could not save the label. Reload the page and try again." };
  refresh();
  return { saved: true };
}

/** Switches a label off for good: its code is never used again. */
export async function deleteLabel(code: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("ski_labels").delete().eq("code", code).select("code");
  if (error || !data?.length) throw new Error("Could not switch the label off. Reload the page and try again.");
  refresh();
}

/** The shop's own numbers: the Customer ID on the skier's place in the shop, the Transaction number on the wax job. Empty clears one. */
export async function saveNumbers(sessionId: string, skierId: string | null, organizationId: string | null, _prev: LabelFormState, form: FormData): Promise<LabelFormState> {
  const supabase = await createClient();
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) redirect("/login");
  const transaction = readNumber(form.get("transaction_no"), "Transaction number");
  if ("error" in transaction) return { error: transaction.error };
  const customer = readNumber(form.get("customer_id"), "Customer ID");
  if ("error" in customer) return { error: customer.error };
  // One Customer ID, one customer, as on the Customers screens.
  const taken = customer.value && organizationId ? await idTaken(supabase, organizationId, customer.value, skierId ?? undefined) : null;
  if (taken) return { error: taken };
  const inUse = await numberInUse(supabase, transaction.value, { jobId: sessionId, skierId }, form.get("allow_transaction"));
  if (inUse) return inUse;
  const failed = { error: "Could not save the numbers. Reload the page and try again." };
  // An update RLS refuses is no error, so a row must come back.
  const job = await supabase.from("wax_sessions").update({ transaction_no: transaction.value }).eq("id", sessionId).select("id");
  if (job.error || !job.data?.length) return failed;
  if (skierId && organizationId && form.has("customer_id")) {
    const place = await supabase
      .from("skier_organizations")
      .update({ customer_id: customer.value })
      .eq("skier_id", skierId)
      .eq("organization_id", organizationId)
      .select("skier_id");
    if (place.error || !place.data?.length) return failed;
  }
  refresh();
  return { saved: true };
}
