import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { rejectCrossOrigin } from "@/lib/admin-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OWNER = "Tzolkin-13";
const REPO = "pluribus-journal";
const DRAFT_BRANCH = "editorial-drafts";
const CATEGORIES = new Set(["science", "theories", "mathematics", "finance", "popular-culture", "books", "cinema", "ancient-civilizations"]);

function githubHeaders(token: string): HeadersInit {
  return { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" };
}

function config() {
  const token = process.env.GITHUB_CONTENTS_TOKEN;
  if (!token) throw new Error("GITHUB_CONTENTS_TOKEN is missing.");
  return token;
}

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) return NextResponse.json({ error: "Yetkisiz." }, { status: 401 });
  try {
    const response = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/contents/content/drafts?ref=${DRAFT_BRANCH}`, {
      headers: githubHeaders(config()),
      cache: "no-store",
    });
    if (response.status === 404) return NextResponse.json({ drafts: [] });
    if (!response.ok) return NextResponse.json({ error: "Taslak listesi alınamadı." }, { status: 502 });
    const entries = await response.json() as Array<{ name: string; path: string; type: string; html_url?: string }>;
    return NextResponse.json({ drafts: entries.filter((entry) => entry.type === "file" && entry.name.endsWith(".json")).map(({ name, path, html_url }) => ({ name, path, url: html_url })) });
  } catch {
    return NextResponse.json({ error: "GitHub bağlantısı yapılandırılamadı." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  if (rejectCrossOrigin(request)) return NextResponse.json({ error: "Origin doğrulanamadı." }, { status: 403 });
  if (!isAdminRequest(request)) return NextResponse.json({ error: "Yetkisiz." }, { status: 401 });
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Geçersiz JSON." }, { status: 400 });
  }

  const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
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

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 80) return NextResponse.json({ error: "Makale kısa adı geçersiz." }, { status: 400 });
  if (!CATEGORIES.has(category)) return NextResponse.json({ error: "Kategori geçersiz." }, { status: 400 });
  const parsedDate = new Date(date + "T00:00:00Z");
  if (!author || author.length > 100 || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date || !Number.isInteger(minutes) || minutes < 1 || minutes > 180) return NextResponse.json({ error: "Yazar, tarih veya okuma süresi geçersiz." }, { status: 400 });
  if (!titleTr || !titleEn || !excerptTr || !excerptEn || !contentTr.trim() || !contentEn.trim()) return NextResponse.json({ error: "Türkçe ve İngilizce başlık, özet ve içerik zorunludur." }, { status: 400 });
  if ([titleTr,titleEn,excerptTr,excerptEn,contentTr,contentEn].some((value) => value.length > 30000)) return NextResponse.json({ error: "İçerik sınırı aşıldı." }, { status: 400 });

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
  if (sources.some((source) => source === null)) return NextResponse.json({ error: "Kaynakları 'Başlık | https://adres' biçiminde girin." }, { status: 400 });

  const article = {
    slug, category, date, author, readingMinutes: minutes, featured: false, status: "draft",
    title: { tr: titleTr, en: titleEn },
    excerpt: { tr: excerptTr, en: excerptEn },
    content: {
      tr: contentTr.split("\n").map((part) => part.trim()).filter(Boolean),
      en: contentEn.split("\n").map((part) => part.trim()).filter(Boolean),
    },
    sources,
  };
  let token: string;
  try { token = config(); } catch { return NextResponse.json({ error: "GitHub token ortam değişkeni yapılandırılmamış." }, { status: 503 }); }
  const repoUrl = `https://api.github.com/repos/${OWNER}/${REPO}`;
  const branchRefUrl = `${repoUrl}/git/ref/heads/${DRAFT_BRANCH}`;
  let branchRef = await fetch(branchRefUrl, { headers: githubHeaders(token), cache: "no-store" });
  if (branchRef.status === 404) {
    const repoResponse = await fetch(repoUrl, { headers: githubHeaders(token), cache: "no-store" });
    if (!repoResponse.ok) return NextResponse.json({ error: "GitHub deposu okunamadı." }, { status: 502 });
    const repoData = await repoResponse.json() as { default_branch: string };
    const baseResponse = await fetch(`${repoUrl}/git/ref/heads/${repoData.default_branch}`, { headers: githubHeaders(token), cache: "no-store" });
    if (!baseResponse.ok) return NextResponse.json({ error: "Ana dal referansı alınamadı." }, { status: 502 });
    const baseData = await baseResponse.json() as { object: { sha: string } };
    const createBranch = await fetch(`${repoUrl}/git/refs`, {
      method: "POST", headers: githubHeaders(token),
      body: JSON.stringify({ ref: `refs/heads/${DRAFT_BRANCH}`, sha: baseData.object.sha }),
    });
    if (!createBranch.ok && createBranch.status !== 422) return NextResponse.json({ error: "Taslak dalı oluşturulamadı." }, { status: 502 });
    branchRef = await fetch(branchRefUrl, { headers: githubHeaders(token), cache: "no-store" });
  }
  if (!branchRef.ok) return NextResponse.json({ error: "Taslak dalı doğrulanamadı." }, { status: 502 });
  const apiUrl = `${repoUrl}/contents/content/drafts/${slug}.json`;
  const existing = await fetch(`${apiUrl}?ref=${DRAFT_BRANCH}`, { headers: githubHeaders(token), cache: "no-store" });
  if (existing.ok) return NextResponse.json({ error: "Bu kısa adla bir taslak zaten var." }, { status: 409 });
  if (existing.status !== 404) return NextResponse.json({ error: "GitHub dosya kontrolü başarısız." }, { status: 502 });

  const saved = await fetch(apiUrl, {
    method: "PUT",
    headers: githubHeaders(token),
    body: JSON.stringify({
      message: `Add editorial draft: ${slug}`,
      content: Buffer.from(JSON.stringify(article, null, 2)).toString("base64"),
      branch: DRAFT_BRANCH,
    }),
  });
  if (!saved.ok) return NextResponse.json({ error: "Taslak GitHub'a kaydedilemedi. Token izinlerini kontrol edin." }, { status: 502 });
  const result = await saved.json() as { commit?: { sha?: string; html_url?: string } };
  return NextResponse.json({ ok: true, commit: result.commit?.sha, url: result.commit?.html_url }, { status: 201 });
}
