import { NextRequest, NextResponse } from "next/server";
import { createAdminSession, verifyAdminPassword } from "@/lib/admin-auth";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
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
      return NextResponse.json({ error: "Parola doğrulanamadı." }, { status: 401 });
    }
    const session = createAdminSession();
    const response = NextResponse.json({ ok: true });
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
