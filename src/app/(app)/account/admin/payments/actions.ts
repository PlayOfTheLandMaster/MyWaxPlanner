"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isMode, modeRefusal, readSetup } from "@/lib/payments/mode";

export type SwitchState = { error?: string };

/** Moves the payments switch. Row Level Security refuses anyone but an admin, by touching no rows. */
export async function setPaymentMode(_: SwitchState, form: FormData): Promise<SwitchState> {
  const mode = form.get("mode");
  if (!isMode(mode)) return { error: "Choose Off, Only me or On." };
  const refusal = modeRefusal(mode, readSetup(process.env));
  if (refusal) return { error: refusal };
  const supabase = await createClient();
  const { data, error } = await supabase.from("payment_settings").update({ mode }).eq("id", true).select("mode");
  if (error || !data?.length) return { error: `Not saved${error ? `: ${error.message}` : ". Reload the page and try again."}` };
  revalidatePath("/account", "layout");
  return {};
}
