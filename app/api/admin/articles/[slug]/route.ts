import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OWNER = "Tzolkin-13";
const REPO = "pluribus-journal";
const BRANCH = "editorial-drafts";
const CATEGORIES = new Set(["science", "theories", "mathematics", "finance", "popular-culture", "books", "cinema", "ancient-civilizations"]);

function headers(token: string): HeadersInit {
  return { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" };
}

function token() {
  const value = process.env.GITHUB_CONTENTS_TOKEN;
  if (!value) throw new Error("GitHub token is not configured.");
  return value;
}

function validate(body: Record<string, unknown>, slug: string) {
  const category = typeof body.category === "string" ? body.category : "";
  const author = typeof body.author === "string" ? body.author.trim() : "";
  const date = typeof body.date === "string" ? body.date : "";
  const minutes = Number(body.readingMinutes);
  const titleTr = typeof body.titleTr === "string" ? body.titleTr.trim() : "";
  const titleEn = typeof body.titleEn === "string" ? body.titleEn.trim() : "";
  const excerptTr = typeof body.excerptTr === "string" ? body.excerptTr.trim() : "";
  const excerptEn = typeof body.excerptEn === "string" ? body.excerptEn.trim() : "";
  const contentTr = typeof body.contentTr === "string" ? body.contentTr : "";
  const contentEn = typeof body.contentEn === "string" ? body.contentEn : "";
  const sourceLines = typeof body.sources === "string" ? body.sources.split("\n").map((line) => line.trim()).filter(Boolean) : [];

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 80) return { error: "Makale kısa adı geçersiz." };
  if (!CATEGORIES.has(category)) return { error: "Kategori geçersiz." };
  const parsedDate = new Date(date + "T00:00:00Z");
  if (!author || author.length > 100 || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date || !Number.isInteger(minutes) || minutes < 1 || minutes > 180) return { error: "Yazar, tarih veya okuma süresi geçersiz." };
  if (!titleTr || !titleEn || !excerptTr || !excerptEn || !contentTr.trim() || !contentEn.trim()) return { error: "Türkçe ve İngilizce başlık, özet ve içerik zorunludur." };
  if ([titleTr, titleEn, excerptTr, excerptEn, contentTr, contentEn].some((value) => value.length > 30000)) return { error: "İçerik sınırı aşıldı." };

  const sources = sourceLines.map((line) => {
    const separator = line.indexOf("|");
    if (separator < 1) return null;
    const label = line.slice(0, separator).trim();
    const url = line.slice(separator + 1).trim();
    try {
      const parsed = new URL(url);
      if (!["https:", "http:"].includes(parsed.protocol) || !label || label.length > 300) return null;
      return { label, url };
    } catch { return null; }
  });
  if (sources.some((source) => source === null)) return { error: "Kaynakları 'Başlık | https://adres' biçiminde girin." };

  return {
    article: {
      slug, category, date, author, readingMinutes: minutes, featured: false, status: "draft",
      title: { tr: titleTr, en: titleEn },
      excerpt: { tr: excerptTr, en: excerptEn },
      content: {
        tr: contentTr.split("\n").map((part) => part.trim()).filter(Boolean),
        en: contentEn.split("\n").map((part) => part.trim()).filter(Boolean),
      },
      sources,
    },
  };
}

export async function GET(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  if (!isAdminRequest(request)) return NextResponse.json({ error: "Yetkisiz." }, { status: 401 });
  try {
    const { slug } = await context.params;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return NextResponse.json({ error: "Geçersiz kısa ad." }, { status: 400 });
    const response = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/contents/content/drafts/${slug}.json?ref=${BRANCH}`, { headers: headers(token()), cache: "no-store" });
    if (!response.ok) return NextResponse.json({ error: response.status === 404 ? "Taslak bulunamadı." : "Taslak okunamadı." }, { status: response.status === 404 ? 404 : 502 });
    const file = await response.json() as { content: string; encoding: string };
    if (file.encoding !== "base64") return NextResponse.json({ error: "Taslak biçimi desteklenmiyor." }, { status: 502 });
    const article = JSON.parse(Buffer.from(file.content, "base64").toString("utf8"));
    if (article.status !== "draft" || article.slug !== slug) return NextResponse.json({ error: "Bu kayıt düzenlenebilir taslak değil." }, { status: 409 });
    return NextResponse.json({ article });
  } catch {
    return NextResponse.json({ error: "GitHub bağlantısı veya taslak verisi okunamadı." }, { status: 502 });
  }
}

export async function PUT(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  if (!isAdminRequest(request)) return NextResponse.json({ error: "Yetkisiz." }, { status: 401 });
  const { slug } = await context.params;
  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; }
  catch { return NextResponse.json({ error: "Geçersiz JSON." }, { status: 400 }); }

  const validated = validate(body, slug);
  if ("error" in validated) return NextResponse.json({ error: validated.error }, { status: 400 });

  try {
    const auth = token();
    const apiUrl = `https://api.github.com/repos/${OWNER}/${REPO}/contents/content/drafts/${slug}.json`;
    const existing = await fetch(`${apiUrl}?ref=${BRANCH}`, { headers: headers(auth), cache: "no-store" });
    if (!existing.ok) return NextResponse.json({ error: existing.status === 404 ? "Taslak bulunamadı." : "Mevcut taslak doğrulanamadı." }, { status: existing.status === 404 ? 404 : 502 });
    const file = await existing.json() as { sha: string };
    const saved = await fetch(apiUrl, {
      method: "PUT", headers: headers(auth),
      body: JSON.stringify({
        message: `Update editorial draft: ${slug}`,
        content: Buffer.from(JSON.stringify(validated.article, null, 2)).toString("base64"),
        sha: file.sha, branch: BRANCH,
      }),
    });
    if (!saved.ok) return NextResponse.json({ error: "Taslak güncellenemedi. GitHub token izinlerini kontrol edin." }, { status: 502 });
    const result = await saved.json() as { commit?: { sha?: string } };
    return NextResponse.json({ ok: true, commit: result.commit?.sha });
  } catch {
    return NextResponse.json({ error: "GitHub bağlantısı yapılandırılamadı." }, { status: 503 });
  }
}
