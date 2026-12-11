"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { passwordRefusal, readNewPassword } from "@/lib/auth/new-password";

export type PasswordState = { error?: string; saved?: boolean };

/**
 * Sets the signed-in person's password: after a "Forgot password?" link
 * (which signs them in and opens this page), or from Account to change it.
 */
export async function setPassword(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const read = readNewPassword(String(formData.get("password") ?? ""), String(formData.get("repeat") ?? ""));
  if ("error" in read) return { error: read.error };
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  const { error } = await supabase.auth.updateUser({ password: read.password });
  if (error) {
    // Supabase refuses the old password again in so many words; say it plainly.
    if (/different from the old/i.test(error.message)) return { error: "That is your current password. Choose a new one." };
    return { error: `The password was not changed: ${passwordRefusal(error)}` };
  }
  return { saved: true };
}
