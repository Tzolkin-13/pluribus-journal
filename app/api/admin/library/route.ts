import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OWNER = "Tzolkin-13";
const REPO = "pluribus-journal";
const REF = "feature/journal-library-foundation";

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) return NextResponse.json({ error: "Yetkisiz." }, { status: 401 });
  try {
    const response = await fetch(
      `https://api.github.com/repos/${OWNER}/${REPO}/contents/library/catalog.json?ref=${REF}`,
      { headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" }, cache: "no-store" }
    );
    if (!response.ok) return NextResponse.json({ error: "Library kataloğu GitHub'dan alınamadı." }, { status: 502 });
    const file = await response.json() as { content?: string; encoding?: string; html_url?: string };
    if (!file.content || file.encoding !== "base64") return NextResponse.json({ error: "Katalog dosyası okunamadı." }, { status: 502 });
    const catalog = JSON.parse(Buffer.from(file.content.replace(/\n/g, ""), "base64").toString("utf8"));
    return NextResponse.json({ catalog: catalog.library, source: file.html_url ?? null });
  } catch {
    return NextResponse.json({ error: "Library verisi çözümlenemedi." }, { status: 502 });
  }
}
