"use server";

import { createClient } from "@/lib/supabase/server";
import { isChartKey, withChartPref } from "@/lib/chart/prefs";

/**
 * Keeps a chart's column choice on the account, so Chrome, the installed app
 * and any other device show the same columns. Called as a choice changes; the
 * device has already kept its own copy, so a failure only means another
 * device will not see it yet.
 */
export async function saveChartPref(key: string, pref: { columns?: string[]; order?: string[] }): Promise<{ saved: boolean }> {
  if (!isChartKey(key)) return { saved: false };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { saved: false };
  const { data: row, error: readError } = await supabase.from("profiles").select("chart_prefs").eq("id", auth.user.id).maybeSingle();
  if (readError || !row) return { saved: false };
  const { data, error } = await supabase
    .from("profiles")
    .update({ chart_prefs: withChartPref(row.chart_prefs, key, pref) })
    .eq("id", auth.user.id)
    .select("id");
  return { saved: !error && (data?.length ?? 0) > 0 };
}
