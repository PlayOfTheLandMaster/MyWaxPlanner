/**
 * The pages a signed-out visitor may open: signing in, and the link in a
 * sign-up or password email. Everything else is the app, and the proxy sends
 * a visitor with no session straight to /login before any of it renders.
 */
const PUBLIC = ["/login", "/auth"];

export function isPublicPath(pathname: string): boolean {
  return PUBLIC.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
