import { NextRequest, NextResponse } from "next/server";
import { createAdminSession, verifyAdminPassword } from "@/lib/admin-auth";
import { checkLoginRateLimit, rejectCrossOrigin } from "@/lib/admin-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (rejectCrossOrigin(request)) {
    return NextResponse.json(
      { error: "Origin doğrulanamadı." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  let limit: Awaited<ReturnType<typeof checkLoginRateLimit>>;
  try {
    limit = await checkLoginRateLimit(request);
  } catch {
    // Fail closed: never bypass brute-force protection if Redis is unavailable
    // or the trusted edge IP / required credentials are missing.
    return NextResponse.json(
      { error: "Giriş güvenlik servisi şu anda kullanılamıyor." },
      { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "60" } },
    );
  }

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Çok fazla giriş denemesi. 15 dakika sonra tekrar deneyin." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter), "Cache-Control": "no-store" } },
    );
  }

  let body: { password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Geçersiz istek." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (typeof body.password !== "string" || body.password.length > 512) {
    return NextResponse.json(
      { error: "Parola gerekli." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    if (!verifyAdminPassword(body.password)) {
      return NextResponse.json(
        { error: "Parola doğrulanamadı." },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }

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
    return NextResponse.json(
      { error: "Yönetici ortam değişkenleri yapılandırılmamış." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
