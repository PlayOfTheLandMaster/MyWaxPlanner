"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { readName } from "@/lib/profile/name";
import { NOT_INVITED, isRefusedSignUp } from "@/lib/invites/email";
import { MIN_PASSWORD, passwordRefusal } from "@/lib/auth/new-password";

// `email` is handed back so the form can keep it: React empties a form after
// its action runs, and retyping an address after a wrong password is a chore.
// sent: an email has gone. The reset button offers it again; sign-up shows CheckEmail instead of its form.
export type AuthState = { error?: string; message?: string; email?: string; first_name?: string; last_initial?: string; sent?: boolean };

function readCredentials(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  return { email, password };
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password } = readCredentials(formData);
  if (!email || !password) return { error: "Enter your email and password.", email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  // One message for every failure: saying which half was wrong tells a
  // stranger which email addresses have accounts.
  if (error) return { error: "That email and password did not match an account.", email };

  redirect("/");
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password } = readCredentials(formData);
  if (!email || !password) return { error: "Enter an email and a password.", email };

  // The name rides along in the account's metadata; the database copies it
  // into the profile when the account is created (handle_new_user).
  const kept = { email, first_name: String(formData.get("first_name") ?? ""), last_initial: String(formData.get("last_initial") ?? "") };
  const name = readName(formData);
  if ("error" in name) return { error: name.error, ...kept };
  if (password.length < MIN_PASSWORD) return { error: `Use a password of at least ${MIN_PASSWORD} characters.`, ...kept };

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${origin}/auth/confirm`, data: name },
  });
  // No invitation for this address: the database refused the account.
  if (error) return { error: isRefusedSignUp(error.message) ? NOT_INVITED : passwordRefusal(error), ...kept };

  // With email confirmation on (Supabase's default for a hosted project) there
  // is no session yet: the person has to click the link first.
  if (!data.session) {
    // CheckEmail says which address to look for, and where: the first emails
    // from a new domain can land in spam (README, Deploying; sent through Resend).
    return { ...kept, sent: true };
  }
  redirect("/");
}

/**
 * The confirmation email once more. Supabase sends nothing, and says nothing,
 * when the address has no account waiting, so this cannot be used to find out.
 */
export async function resendSignUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Start again and enter your email address." };
  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: `${origin}/auth/confirm` } });
  if (error) {
    return error.status === 429 || /rate limit|security purposes/i.test(error.message)
      ? { error: "A link was sent a moment ago. Wait a minute, then try again." }
      : { error: "The link could not be sent. Try again in a few minutes." };
  }
  return { message: "Sent again. Use the newest email: the link in the earlier one no longer works.", sent: true };
}

/**
 * "Forgot password?": Supabase emails a link that signs the person in and
 * opens the new-password page (/auth/confirm sends it there). The answer is
 * the same whether or not the address has an account, so the form cannot be
 * used to find out who has one.
 */
export async function requestReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Enter the email address you sign in with.", email };
  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/confirm` });
  // Sending too often is the one failure worth naming: it says nothing about the address.
  if (error && (error.status === 429 || /rate limit|security purposes/i.test(error.message))) {
    return { error: "A link was sent a moment ago. Wait a minute, then try again.", email, sent: true };
  }
  return {
    message: `If ${email} has an account, a link to set a new password is on its way. It comes from noreply@mywaxplanner.com: if it isn't there in a few minutes, look in spam or junk. Open it on this device, in this browser.`,
    email,
    sent: true,
  };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
