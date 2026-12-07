// Where the links in the app's emails land: "confirm your email" and "set a
// new password". Supabase sends either a one-time `code` (the default PKCE
// flow) or a `token_hash` (if the email template is customised to send one);
// both are exchanged for a session here.

import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { NEW_PASSWORD_PATH, isRecoverySession } from "@/lib/auth/recovery";

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  const supabase = await createClient();
  let ok = false;
  let recovery = false;
  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
    recovery = isRecoverySession(data.session?.access_token);
  } else if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
    recovery = type === "recovery";
  }

  // Always land on a fixed path: a `next=` parameter taken from the link
  // would let anyone build a link that signs you in and sends you elsewhere.
  // A reset link opens the new-password page; a link that failed says so on
  // sign-in, and which kind it was, so the advice fits.
  const to = !ok ? (type === "recovery" ? "/login?error=reset" : "/login?error=link") : recovery ? NEW_PASSWORD_PATH : "/";
  return NextResponse.redirect(new URL(to, url.origin));
}
