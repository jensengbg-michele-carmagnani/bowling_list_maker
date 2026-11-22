import { NextRequest, NextResponse } from "next/server";
import { createSessionToken, getAuthConfig, passwordMatches, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "@/server/auth";

export const dynamic = "force-dynamic";

const MAX_FAILURES = 5;
const LOCK_WINDOW_MS = 15 * 60 * 1000;
const failures = new Map<string, { count: number; resetAt: number }>();

export async function POST(request: NextRequest) {
  const config = getAuthConfig();
  if (!config) {
    return NextResponse.json({ message: "Accesso non configurato: imposta APP_PASSWORD e AUTH_SECRET" }, { status: 503 });
  }

  const client = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const attempt = failures.get(client);
  if (attempt && attempt.resetAt > now && attempt.count >= MAX_FAILURES) {
    return NextResponse.json({ message: "Troppi tentativi. Riprova tra 15 minuti." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const password = typeof body?.password === "string" ? body.password.slice(0, 200) : "";
  if (!(await passwordMatches(password, config.password, config.secret))) {
    const count = attempt && attempt.resetAt > now ? attempt.count + 1 : 1;
    failures.set(client, { count, resetAt: attempt && attempt.resetAt > now ? attempt.resetAt : now + LOCK_WINDOW_MS });
    return NextResponse.json({ message: "Password non corretta" }, { status: 401 });
  }

  failures.delete(client);
  const response = NextResponse.json({ ok: true });
  const protocol = request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "");
  response.cookies.set(SESSION_COOKIE, await createSessionToken(config.secret), {
    httpOnly: true,
    sameSite: "lax",
    secure: protocol === "https",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS
  });
  return response;
}
