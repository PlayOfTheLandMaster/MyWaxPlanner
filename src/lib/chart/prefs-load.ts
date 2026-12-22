import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/auth/current-user";
import { readChartPref, type ChartKey, type ChartPref } from "./prefs";

/** Every chart's choice saved on the account, read once per request. */
const loadAll = cache(async (): Promise<unknown> => {
  if (!(await currentUser())) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("chart_prefs").maybeSingle();
  return data?.chart_prefs ?? null;
});

/** One chart's column choice from the account, or null (none saved, or the read failed: the device's own copy is then used). */
export async function loadChartPref(key: ChartKey): Promise<ChartPref | null> {
  return readChartPref(await loadAll(), key);
}
