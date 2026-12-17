import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/auth/current-user";
import { readWaxesFor, type WaxesFor } from "./waxes-for";

/** The welcome screen's answer, read once per request (the tab bar and a page may both ask). */
export const loadWaxesFor = cache(async (): Promise<WaxesFor | null> => {
  if (!(await currentUser())) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("waxes_for").maybeSingle();
  return readWaxesFor(data?.waxes_for);
});
