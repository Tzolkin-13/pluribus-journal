import { NextRequest, NextResponse } from "next/server";
import { clearAdminCookieOptions } from "@/lib/admin-auth";
import { rejectCrossOrigin } from "@/lib/admin-security";

export async function POST(request: NextRequest) {
  if (rejectCrossOrigin(request)) {
    return NextResponse.json({ error: "Origin doğrulanamadı." }, { status: 403 });
  }
  const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  const options = clearAdminCookieOptions();
  response.cookies.set(options.name, "", options);
  return response;
}
