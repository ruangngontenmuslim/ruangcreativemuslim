import NextAuth from "next-auth";
import { authConfig } from "./auth.config";
import { NextResponse } from "next/server";
import type { NextFetchEvent, NextMiddleware, NextRequest } from "next/server";

const { auth } = NextAuth(authConfig);

const protectedAuthProxy = auth((req) => {
  const isLoggedIn = !!req.auth;

  if (!isLoggedIn) {
    const redirectUrl = new URL("/login", req.url);
    redirectUrl.searchParams.set("redirect", req.nextUrl.pathname);
    return NextResponse.redirect(redirectUrl);
  }

  return NextResponse.next();
});

function hasNextAuthSessionCookie(req: NextRequest): boolean {
  return req.cookies.getAll().some(
    ({ name }) =>
      name === "authjs.session-token" ||
      name === "__Secure-authjs.session-token" ||
      name.startsWith("authjs.session-token.") ||
      name.startsWith("__Secure-authjs.session-token.") ||
      name === "next-auth.session-token" ||
      name === "__Secure-next-auth.session-token" ||
      name.startsWith("next-auth.session-token.") ||
      name.startsWith("__Secure-next-auth.session-token.")
  );
}

export function proxy(req: NextRequest, event: NextFetchEvent) {
  if (req.nextUrl.pathname === "/") {
    const hasSessionCookie = hasNextAuthSessionCookie(req);
    const hasOrderId = req.nextUrl.searchParams.has("order_id");

    if (hasSessionCookie || hasOrderId) {
      const memberUrl = req.nextUrl.clone();
      memberUrl.pathname = "/home-member";
      return NextResponse.rewrite(memberUrl);
    }

    // Anonymous guest visitors serve directly from ISR/CDN static cache
    return NextResponse.next();
  }

  return (protectedAuthProxy as unknown as NextMiddleware)(req, event);
}

export default proxy;

// Route / guest-vs-member split + halaman terproteksi login
export const config = {
  matcher: [
    "/",
    "/pengaturan",
    "/pengaturan/:path*",
    "/dashboard",
    "/dashboard/:path*",
    "/onboarding",
    "/onboarding/:path*",
  ],
};
