import { NextResponse } from "next/server";
import { clearAdminCookieOptions } from "@/lib/admin-auth";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  const options = clearAdminCookieOptions();
  response.cookies.set(options.name, "", options);
  return response;
}
