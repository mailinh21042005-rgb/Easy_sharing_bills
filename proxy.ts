import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

// Lạc quan: chỉ xem có cookie, không gọi CSDL
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(
      new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/profile/:path*",
    "/groups/:path*",
    "/notifications/:path*",
    "/scan-bill/:path*",
    "/minigames/:path*",
    "/transactions/:path*",
    "/complete-profile/:path*",
  ],
};