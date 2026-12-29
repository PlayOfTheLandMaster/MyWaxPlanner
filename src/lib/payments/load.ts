import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isMode, type PaymentMode } from "./mode";

/** Off when it cannot be read: a fault must never offer something for sale. */
export async function loadPaymentMode(supabase: SupabaseClient): Promise<PaymentMode> {
  const { data, error } = await supabase.from("payment_settings").select("mode").maybeSingle();
  if (error) console.error(`Could not read the payments switch: ${error.message}`);
  return isMode(data?.mode) ? data.mode : "off";
}
