"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

type LibraryRecord = {
  id: string;
  title: string;
  title_tr?: string;
  domain: string;
  collection?: string;
  record_type: string;
  status: string;
  evidence_label?: string;
  owner?: string;
  created?: string;
  updated?: string;
  summary?: string;
  path?: string;
  languages?: string[];
};

type RecordResponse = { record: LibraryRecord; content: string; source?: string | null; ref: string };

const statusLabels: Record<string, string> = {
  inbox: "Gelen", draft: "Taslak", research: "Araştırma", testing: "Test",
  revision: "Revizyon", "internal-review": "İç inceleme", "editorial-review": "Editoryal inceleme",
  approved: "Onaylandı", published: "Yayında", archived: "Arşiv", corrected: "Düzeltildi",
};

export default function LibraryRecordDetailPage() {
  const params = useParams<{ id: string }>();
  const id = decodeURIComponent(params.id);
  const [data, setData] = useState<RecordResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/admin/library/" + encodeURIComponent(id), { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Kayıt yüklenemedi.");
        if (active) setData(result as RecordResponse);
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : "Kayıt yüklenemedi.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [id]);

  return (
    <main className="admin-shell library-shell">
      <header className="admin-top">
        <Link href="/">P. <span>PLURIBUS Journal</span></Link>
        <span>LIBRARY / RECORD DETAIL</span>
      </header>
      <section className="library-workspace">
        <div className="library-record-heading">
          <div>
            <p className="eyebrow">KNOWLEDGE RECORD</p>
            <h1>Kayıt detayları</h1>
          </div>
          <Link className="library-outline" href="/library">← Kütüphaneye dön</Link>
        </div>
        {loading && <p className="admin-muted">Kayıt yükleniyor…</p>}
        {error && <p className="admin-message" role="alert">{error}</p>}
        {data && (
          <>
            <article className="library-record-detail">
              <div className="library-record-id">{data.record.id}</div>
              <h2>{data.record.title_tr || data.record.title}</h2>
              {data.record.title_tr && data.record.title_tr !== data.record.title && <p className="admin-muted">{data.record.title}</p>}
              <p>{data.record.summary}</p>
              <div className="library-record-meta">
                {data.record.domain} · {data.record.record_type} · {statusLabels[data.record.status] ?? data.record.status}
              </div>
              <dl className="library-detail-meta">
                <div><dt>Kanıt durumu</dt><dd>{data.record.evidence_label ?? "Belirtilmemiş"}</dd></div>
                <div><dt>Sorumlu</dt><dd>{data.record.owner ?? "Belirtilmemiş"}</dd></div>
                <div><dt>Oluşturulma</dt><dd>{data.record.created ?? "—"}</dd></div>
                <div><dt>Güncelleme</dt><dd>{data.record.updated ?? "—"}</dd></div>
                <div><dt>Diller</dt><dd>{(data.record.languages ?? []).join(" / ") || "—"}</dd></div>
                <div><dt>Kaynak branch</dt><dd>{data.ref}</dd></div>
              </dl>
              {data.source && <a className="library-open" href={data.source} target="_blank" rel="noreferrer">GitHub kaynak dosyası ↗</a>}
            </article>
            <section className="library-record-content">
              <p className="eyebrow">FULL RECORD / MARKDOWN SOURCE</p>
              <pre>{data.content}</pre>
            </section>
            <p className="library-footnote">Kayıt içeriği ve iş akışı durumu, bilimsel doğruluk veya yayın onayı anlamına gelmez. Yayın kararı insan editörün açık onayını gerektirir.</p>
          </>
        )}
      </section>
      <footer className="admin-footer">PLURIBUS JOURNAL LIBRARY · INTERNAL DEVELOPMENT ONLY</footer>
    </main>
  );
}
