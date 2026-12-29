/**
 * The pages a signed-out visitor may open: signing in, the link in a sign-up
 * or password email, and a skier's feedback page (/feedback/<token>), which
 * guards itself with the token; and where Stripe reports a payment, which
 * guards itself with a signature; and the page a ski label opens (/s/<code>), which
 * guards itself with the code.
 * Everything else is the app, and the proxy sends
 * a visitor with no session straight to /login before any of it renders.
 */
const PUBLIC = ["/login", "/auth", "/feedback", "/api/stripe/webhook", "/s"];

export function isPublicPath(pathname: string): boolean {
  return PUBLIC.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
