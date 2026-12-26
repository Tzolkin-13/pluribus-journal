import { NextRequest, NextResponse } from "next/server";
import { createAdminSession, verifyAdminPassword } from "@/lib/admin-auth";
import { checkLoginRateLimit, clearFailedLogins, recordFailedLogin, rejectCrossOrigin } from "@/lib/admin-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (rejectCrossOrigin(request)) {
    return NextResponse.json({ error: "Origin doğrulanamadı." }, { status: 403 });
  }
  const limit = checkLoginRateLimit(request);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Çok fazla başarısız giriş denemesi. Bir süre sonra tekrar deneyin." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter), "Cache-Control": "no-store" } },
    );
  }

  let body: { password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }
  if (typeof body.password !== "string" || body.password.length > 512) {
    return NextResponse.json({ error: "Parola gerekli." }, { status: 400 });
  }
  try {
    if (!verifyAdminPassword(body.password)) {
      const attempt = recordFailedLogin(request);
      return NextResponse.json(
        { error: "Parola doğrulanamadı." },
        { status: 401, headers: attempt.blocked ? { "Retry-After": String(attempt.retryAfter), "Cache-Control": "no-store" } : { "Cache-Control": "no-store" } },
      );
    }
    clearFailedLogins(request);
    const session = createAdminSession();
    const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
    response.cookies.set(session.name, session.value, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: session.maxAge,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Yönetici ortam değişkenleri yapılandırılmamış." }, { status: 503 });
  }
}
