// Next 16 calls this file `proxy.ts` (it was `middleware.ts`). It keeps the
// Supabase session cookie fresh, and sends a visitor with no session straight
// to /login before any page renders (the owner's request): the (app) layout's
// own check runs beside its pages, not before them, so on its own it let the
// pages start loading the skier list and profile first. The layout and
// `loadSkierContext` still check too, and Row Level Security is what actually
// keeps one skier's data from another.

import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { supabasePublishableKey, supabaseUrl } from "@/lib/supabase/env";
import { isPublicPath } from "@/lib/auth/public-paths";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl(), supabasePublishableKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // Refreshes an expired access token. Must run before anything renders.
  const { data } = await supabase.auth.getUser();

  if (!data.user && !isPublicPath(request.nextUrl.pathname)) {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    login.search = "";
    const redirect = NextResponse.redirect(login);
    // Keep any cookie the refresh just cleared or rewrote.
    for (const c of response.cookies.getAll()) redirect.cookies.set(c);
    return redirect;
  }

  return response;
}

export const config = {
  // Skip static files and images; everything else may need a fresh session.
  // /api/version is asked every few minutes by every open page, and the manifest by
  // a phone installing the app; neither needs a session.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|api/version|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
