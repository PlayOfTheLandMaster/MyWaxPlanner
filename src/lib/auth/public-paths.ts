/**
 * The pages a signed-out visitor may open: signing in, the link in a sign-up
 * or password email, and a skier's feedback page (/feedback/<token>), which
 * guards itself with the token. Everything else is the app, and the proxy sends
 * a visitor with no session straight to /login before any of it renders.
 */
const PUBLIC = ["/login", "/auth", "/feedback"];

export function isPublicPath(pathname: string): boolean {
  return PUBLIC.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
