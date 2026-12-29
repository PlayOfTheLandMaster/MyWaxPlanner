"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/learn/load";
import { readCatalogue, setUpCatalogue } from "@/lib/payments/catalogue";
import { stripeClient } from "@/lib/payments/stripe";
import { isMode, modeRefusal, readSetup } from "@/lib/payments/mode";

export type SwitchState = { error?: string };

/** Stripe's own words help here: only the admin reads them, and they name a wrong or too narrow key. */
const stripeProblem = (e: unknown) => `Stripe did not answer as expected: ${e instanceof Error ? e.message : e}`;

/** Makes the five plans and the Manage page in Stripe, or puts right what differs. Safe to press again. */
export async function setUpPlans(): Promise<SwitchState> {
  // Checked here: Row Level Security does not guard Stripe.
  if (!(await isAdmin(await createClient()))) return { error: "Only an admin can do this." };
  if (!readSetup(process.env).stripeKey) return { error: "The Stripe key is not set yet." };
  try {
    await setUpCatalogue(stripeClient());
  } catch (e) {
    return { error: stripeProblem(e) };
  }
  revalidatePath("/account/admin/payments");
  return {};
}

/** Moves the payments switch. Row Level Security refuses anyone but an admin, by touching no rows. */
export async function setPaymentMode(_: SwitchState, form: FormData): Promise<SwitchState> {
  const mode = form.get("mode");
  if (!isMode(mode)) return { error: "Choose Off, Only me or On." };
  const refusal = modeRefusal(mode, readSetup(process.env));
  if (refusal) return { error: refusal };
  const supabase = await createClient();
  if (!(await isAdmin(supabase))) return { error: "Only an admin can do this." };
  if (mode !== "off") {
    try {
      if (!(await readCatalogue(stripeClient())).ready) return { error: "Set up the plans in Stripe first, below." };
    } catch (e) {
      return { error: stripeProblem(e) };
    }
  }
  const { data, error } = await supabase.from("payment_settings").update({ mode }).eq("id", true).select("mode");
  if (error || !data?.length) return { error: `Not saved${error ? `: ${error.message}` : ". Reload the page and try again."}` };
  revalidatePath("/account", "layout");
  return {};
}
