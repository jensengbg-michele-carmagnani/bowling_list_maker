import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createSessionToken, getAuthConfig, isEmailAllowed, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "@/server/auth";

export const dynamic = "force-dynamic";

const MAX_FAILURES = 5;
const LOCK_WINDOW_MS = 15 * 60 * 1000;
const INVALID_CREDENTIALS = "Email o password non corretti";
const failures = new Map<string, { count: number; resetAt: number }>();

export async function POST(request: NextRequest) {
  const config = getAuthConfig();
  const supabaseUrl = process.env.SUPABASE_URL;
  const publicKey = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY;
  if (!config || !supabaseUrl || !publicKey) {
    return NextResponse.json({ message: "Accesso non configurato: imposta AUTH_SECRET, ALLOWED_EMAILS e le chiavi Supabase" }, { status: 503 });
  }

  const client = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const attempt = failures.get(client);
  if (attempt && attempt.resetAt > now && attempt.count >= MAX_FAILURES) {
    return NextResponse.json({ message: "Troppi tentativi. Riprova tra 15 minuti." }, { status: 429 });
  }

  const rejectLogin = () => {
    const isOpen = !!attempt && attempt.resetAt > now;
    failures.set(client, { count: isOpen ? attempt.count + 1 : 1, resetAt: isOpen ? attempt.resetAt : now + LOCK_WINDOW_MS });
    return NextResponse.json({ message: INVALID_CREDENTIALS }, { status: 401 });
  };

  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().slice(0, 254) : "";
  const password = typeof body?.password === "string" ? body.password.slice(0, 200) : "";
  if (!email || !password || !isEmailAllowed(email, config.allowedEmails)) return rejectLogin();

  const auth = createClient(supabaseUrl, publicKey, { auth: { persistSession: false, autoRefreshToken: false } }).auth;
  const { data, error } = await auth.signInWithPassword({ email, password });
  if (error && (!error.status || error.status >= 500)) {
    return NextResponse.json({ message: "Servizio di accesso non raggiungibile. Riprova." }, { status: 502 });
  }
  if (error || !data.user?.email || !isEmailAllowed(data.user.email, config.allowedEmails)) return rejectLogin();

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
