import { NextResponse, type NextRequest } from "next/server";
import { getAuthConfig, SESSION_COOKIE, verifySessionToken } from "./server/auth";

const PUBLIC_PATHS = new Set(["/login", "/api/auth/login", "/api/health"]);
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isApi = pathname.startsWith("/api/");

  if (!SAFE_METHODS.has(request.method) && !isSameOrigin(request)) {
    return NextResponse.json({ message: "Richiesta non consentita" }, { status: 403 });
  }

  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next();

  // Without configured credentials the app stays locked rather than open.
  const config = getAuthConfig();
  const isAuthenticated = !!config && (await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value, config.secret));
  if (isAuthenticated) return NextResponse.next();

  if (isApi) return NextResponse.json({ message: "Accesso richiesto" }, { status: 401 });
  return NextResponse.redirect(new URL("/login", request.url));
}

function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|_next/hmr|_next/webpack-hmr|product-icons|brand-mark.svg|favicon.ico).*)"]
};
