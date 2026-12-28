"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Draft = { name: string; path: string; url?: string };
const categories = [
  ["science", "Bilim"], ["theories", "Teoriler"], ["mathematics", "Matematik"],
  ["finance", "Finans"], ["popular-culture", "Popüler Kültür"], ["books", "Kitaplar"],
  ["cinema", "Sinema"], ["ancient-civilizations", "Antik Uygarlıklar"],
];

export default function EditorialAdminPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [form, setForm] = useState({
    slug: "", category: "science", date: new Date().toISOString().slice(0, 10),
    author: "", readingMinutes: "8", titleTr: "", titleEn: "",
    excerptTr: "", excerptEn: "", contentTr: "", contentEn: "", sources: "",
  });

  async function loadDrafts() {
    const response = await fetch("/api/admin/articles", { cache: "no-store" });
    if (response.status === 401) { setAuthenticated(false); return; }
    const data = await response.json();
    if (response.ok) setDrafts(data.drafts ?? []);
    else setMessage(data.error ?? "Taslaklar alınamadı.");
  }

  useEffect(() => { void loadDrafts(); }, []);

  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Giriş başarısız.");
      setAuthenticated(true); setPassword(""); setMessage("Editoryal oturum açıldı.");
      await loadDrafts();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Giriş başarısız."); }
    finally { setBusy(false); }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false); setDrafts([]); setMessage("Oturum kapatıldı.");
  }

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function editDraft(fileName: string) {
    const slug = fileName.replace(/\.json$/, "");
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/articles/${encodeURIComponent(slug)}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Taslak açılamadı.");
      const article = data.article;
      setForm({
        slug: article.slug, category: article.category, date: article.date, author: article.author,
        readingMinutes: String(article.readingMinutes), titleTr: article.title?.tr ?? "", titleEn: article.title?.en ?? "",
        excerptTr: article.excerpt?.tr ?? "", excerptEn: article.excerpt?.en ?? "",
        contentTr: (article.content?.tr ?? []).join("\n"), contentEn: (article.content?.en ?? []).join("\n"),
        sources: (article.sources ?? []).map((source: { label: string; url: string }) => `${source.label} | ${source.url}`).join("\n"),
      });
      setEditingSlug(slug); setMessage(`“${slug}” taslağı düzenleme için açıldı.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Taslak açılamadı."); }
    finally { setBusy(false); }
  }

  function resetEditor(nextMessage = "Yeni taslak formu hazır.") {
    setEditingSlug(null);
    setForm((current) => ({ ...current, slug: "", titleTr: "", titleEn: "", excerptTr: "", excerptEn: "", contentTr: "", contentEn: "", sources: "" }));
    setMessage(nextMessage);
  }

  async function saveDraft(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch(editingSlug ? `/api/admin/articles/${encodeURIComponent(editingSlug)}` : "/api/admin/articles", {
        method: editingSlug ? "PUT" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, readingMinutes: Number(form.readingMinutes) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Taslak kaydedilemedi.");
      const successMessage = editingSlug ? "Taslak güncellendi. Henüz yayımlanmadı." : "Taslak GitHub'a kaydedildi. Yayınlanmadı; editoryal inceleme bekliyor.";
      resetEditor(successMessage); await loadDrafts();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Kaydetme başarısız."); }
    finally { setBusy(false); }
  }

  return (
    <main className="admin-shell">
      <header className="admin-top"><Link href="/">P. <span>PLURIBUS Journal</span></Link><span>EDITORIAL DESK / PRIVATE</span></header>
      {!authenticated ? (
        <section className="admin-login">
          <p className="eyebrow">RESTRICTED ACCESS</p>
          <h1>Editoryal<br />yönetim.</h1>
          <p className="admin-muted">Yönetici parolanla oturum aç. Parola tarayıcıda saklanmaz.</p>
          <form onSubmit={login}>
            <label htmlFor="admin-password">Yönetici parolası</label>
            <input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            <button disabled={busy}>{busy ? "Kontrol ediliyor…" : "Giriş yap"}</button>
          </form>
          {message && <p className="admin-message" role="status">{message}</p>}
        </section>
      ) : (
        <section className="admin-workspace">
          <div className="admin-heading">
            <div><p className="eyebrow">EDITORIAL WORKSPACE</p><h1>İçerik masası</h1><p className="admin-muted">Burada oluşturulan her kayıt taslaktır. Yayın için ayrı editoryal onay gerekir.</p></div>
            <div className="library-actions"><Link className="library-outline" href="/library">PLURIBUS Library ↗</Link><button className="admin-logout" onClick={logout}>Oturumu kapat</button></div>
          </div>
          <div className="admin-columns">
            <form className="admin-form" onSubmit={saveDraft}>
              <h2>{editingSlug ? `Taslağı düzenle: ${editingSlug}` : "Yeni makale taslağı"}</h2>
              <div className="admin-two">
                <div><label>Kısa ad (slug)</label><input value={form.slug} onChange={(e) => update("slug", e.target.value)} placeholder="ornek-makale" required /></div>
                <div><label>Kategori</label><select value={form.category} onChange={(e) => update("category", e.target.value)}>{categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
                <div><label>Yazar</label><input value={form.author} onChange={(e) => update("author", e.target.value)} required /></div>
                <div><label>Tarih</label><input type="date" value={form.date} onChange={(e) => update("date", e.target.value)} required /></div>
                <div><label>Okuma süresi (dk)</label><input type="number" min="1" max="180" value={form.readingMinutes} onChange={(e) => update("readingMinutes", e.target.value)} required /></div>
              </div>
              <h3>Türkçe</h3>
              <label>Başlık</label><input value={form.titleTr} onChange={(e) => update("titleTr", e.target.value)} required />
              <label>Kısa özet</label><textarea rows={2} value={form.excerptTr} onChange={(e) => update("excerptTr", e.target.value)} required />
              <label>İçerik (her paragraf ayrı satırda)</label><textarea rows={7} value={form.contentTr} onChange={(e) => update("contentTr", e.target.value)} required />
              <h3>English</h3>
              <label>Title</label><input value={form.titleEn} onChange={(e) => update("titleEn", e.target.value)} required />
              <label>Excerpt</label><textarea rows={2} value={form.excerptEn} onChange={(e) => update("excerptEn", e.target.value)} required />
              <label>Article body (one paragraph per line)</label><textarea rows={7} value={form.contentEn} onChange={(e) => update("contentEn", e.target.value)} required />
              <h3>Kaynaklar</h3>
              <label>Her satır: Kaynak başlığı | https://adres</label>
              <textarea rows={3} value={form.sources} onChange={(e) => update("sources", e.target.value)} placeholder={"Makale / kurum / tarih | https://…"} />
              <button disabled={busy}>{busy ? "Kaydediliyor…" : editingSlug ? "Taslağı güncelle" : "Taslağı GitHub'a kaydet"}</button>
              {editingSlug && <button type="button" className="admin-logout" disabled={busy} onClick={() => resetEditor()}>Düzenlemeyi iptal et</button>}
              {message && <p className="admin-message" role="status">{message}</p>}
            </form>
            <aside className="admin-drafts">
              <h2>Kayıtlı taslaklar <span>{drafts.length}</span></h2>
              {drafts.length ? <ul>{drafts.map((draft) => <li key={draft.path}><button type="button" className="admin-draft-link" disabled={busy} onClick={() => void editDraft(draft.name)}>{draft.name} · Düzenle</button> <a href={draft.url ?? "#"} target="_blank" rel="noreferrer">GitHub ↗</a></li>)}</ul> : <p className="admin-muted">Henüz taslak yok.</p>}
              <p className="admin-note">Bu panel yayınlama yetkisi taşımaz. Taslaklar içerik deposunda kalır; editör onayı ve yayın dalına alınma işlemi ayrı yürütülür.</p>
            </aside>
          </div>
        </section>
      )}
      <footer className="admin-footer">PLURIBUS JOURNAL · BEYOND THE KNOWN</footer>
    </main>
  );
}
