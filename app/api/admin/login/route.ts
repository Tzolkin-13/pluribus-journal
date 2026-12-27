import { NextRequest, NextResponse } from "next/server";
import { createAdminSession, verifyAdminPassword } from "@/lib/admin-auth";
import { checkLoginRateLimit, rejectCrossOrigin } from "@/lib/admin-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function getRateLimitFailureCode(error: unknown) {
  if (error instanceof Error) {
    if (error.message === "Distributed login rate limiting is not configured.") {
      return "missing_redis_credentials";
    }
    if (error.message === "Trusted client IP is unavailable.") {
      return "missing_trusted_ip";
    }
  }

  // Do not log provider error messages: they may contain sensitive request details.
  return "redis_request_failed";
}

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
  } catch (error) {
    // Log only a fixed, allowlisted reason. Never log tokens, URLs, IPs,
    // request headers, passwords, or raw provider error messages.
    console.error("[admin-login] rate_limit_unavailable", {
      reason: getRateLimitFailureCode(error),
    });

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
  } catch (error) {
    let reason = "admin_auth_failed";
    if (error instanceof Error) {
      if (error.message === "JOURNAL_ADMIN_PASSWORD must be at least 16 characters.") {
        reason = "missing_admin_password";
      } else if (error.message === "JOURNAL_SESSION_SECRET must be at least 32 characters.") {
        reason = "missing_session_secret";
      }
    }
    // Fixed allowlisted reason only; never log credentials or raw errors.
    console.error("[admin-login] admin_auth_unavailable", { reason });
    return NextResponse.json(
      { error: "Yönetici ortam değişkenleri yapılandırılmamış." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
