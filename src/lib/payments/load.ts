import "server-only";
import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { currentUser } from "@/lib/auth/current-user";
import { isAdmin } from "@/lib/learn/load";
import { createClient } from "@/lib/supabase/server";
import { mySubscription, type MySubscription, type SubscriptionRow } from "./mine";
import { canBuy, isMode, readSetup, type PaymentMode } from "./mode";

/** Off when it cannot be read: a fault must never offer something for sale. */
export async function loadPaymentMode(supabase: SupabaseClient): Promise<PaymentMode> {
  const { data, error } = await supabase.from("payment_settings").select("mode").maybeSingle();
  if (error) console.error(`Could not read the payments switch: ${error.message}`);
  return isMode(data?.mode) ? data.mode : "off";
}

export type MyPayments = {
  /** Whether the paid plans are shown for sale. */
  offered: boolean;
  /** Made free by the admin: nothing to buy. */
  free: boolean;
  subscription: MySubscription | null;
  rows: SubscriptionRow[];
  /** The read failed, so "not paying" is not known. */
  failed: boolean;
};

/** What Your plan shows about paying; read once per request. */
export const loadMyPayments = cache(async (): Promise<MyPayments | null> => {
  const user = await currentUser();
  if (!user) return null;
  const supabase = await createClient();
  // By account, although Row Level Security is there: the admin may read everyone's.
  const [mode, admin, mine, plan] = await Promise.all([
    loadPaymentMode(supabase),
    isAdmin(supabase),
    supabase
      .from("payment_subscriptions")
      .select("id,customer_id,plan,status,live,paid_until,ends_at")
      .eq("user_id", user.id)
      .order("seen_at", { ascending: false }),
    supabase.from("account_plans").select("free").eq("user_id", user.id).maybeSingle(),
  ]);
  if (mine.error) console.error(`Could not read subscriptions: ${mine.error.message}`);
  const setup = readSetup(process.env);
  const rows = (mine.data ?? []) as SubscriptionRow[];
  const free = plan.data?.free === true;
  return {
    // The admin rehearses whatever their own account is.
    offered: canBuy(mode, admin) && (!free || admin) && setup.stripeKey !== null,
    free,
    subscription: mySubscription(rows, setup.stripeKey !== "test"),
    rows,
    failed: mine.error !== null,
  };
});
