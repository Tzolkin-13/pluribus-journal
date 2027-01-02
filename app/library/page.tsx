"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type RecordItem = {
  id: string; title: string; title_tr?: string; domain: string; collection: string;
  record_type: string; status: string; updated?: string; languages?: string[]; summary?: string;
  path?: string; related_article_slug?: string; editorial_note?: string;
};
type Catalog = {
  name: string; tagline: string; version: string;
  domains: { id: string; name: string; purpose: string }[];
  record_states: string[]; workflow: { status_transitions: Record<string,string[]> }; records: RecordItem[];
};
const statusLabels: Record<string,string> = {
  inbox:"Gelen", draft:"Taslak", research:"Araştırma", testing:"Test", revision:"Revizyon",
  "internal-review":"İç inceleme", "editorial-review":"Editoryal inceleme",
  approved:"Onaylandı", published:"Yayında", archived:"Arşiv", corrected:"Düzeltildi"
};
const domainLabels: Record<string,string> = {
  "knowledge-core":"Knowledge Core", "research-lab":"Research Lab",
  "intelligence-development":"Intelligence Development", "technology-lab":"Technology Lab",
  "editorial-public-knowledge":"Editorial & Public Knowledge"
};

export default function LibraryWorkspace() {
  const [authenticated,setAuthenticated] = useState(false);
  const [password,setPassword] = useState("");
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [catalog,setCatalog] = useState<Catalog|null>(null);
  const [query,setQuery] = useState("");
  const [status,setStatus] = useState("all");
  const [domain,setDomain] = useState("all");
  const [recordType,setRecordType] = useState("all");
  const [evidence,setEvidence] = useState("all");
  const [showCreate,setShowCreate] = useState(false);
  const [saving,setSaving] = useState(false);
  const [draft,setDraft] = useState({title:"",title_tr:"",domain:"research-lab",record_type:"research-dossier",collection:"science",owner:"PLURIBUS",summary:"",evidence_label:"hypothesis",content:""});

  const loadCatalog = useCallback(async () => {
    const response = await fetch("/api/admin/library",{cache:"no-store"});
    if(response.status===401){setAuthenticated(false);return;}
    const data = await response.json();
    if(!response.ok) throw new Error(data.error ?? "Katalog yüklenemedi.");
    setCatalog(data.catalog as Catalog);
  },[]);

  useEffect(()=>{
    let active=true;
    async function restoreSession(){
      try{
        const response=await fetch("/api/admin/session",{cache:"no-store"});
        if(!response.ok||!active)return;
        const data=await response.json();
        if(data.authenticated&&active){
          setAuthenticated(true);
          await loadCatalog();
        }
      }catch(error){
        if(active)setMessage(error instanceof Error?error.message:"Oturum kontrol edilemedi.");
      }
    }
    void restoreSession();
    return ()=>{active=false;};
  },[loadCatalog]);

  async function login(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setMessage("");
    try{
      const response=await fetch("/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error??"Giriş başarısız.");
      setAuthenticated(true);setPassword("");await loadCatalog();setMessage("Library oturumu açıldı.");
    }catch(error){setMessage(error instanceof Error?error.message:"Giriş başarısız.");}
    finally{setBusy(false);}
  }
  async function updateStatus(item:RecordItem,nextStatus:string){const previous=item.status;setMessage("");setCatalog((current)=>current?({...current,records:current.records.map((record)=>record.id===item.id?({...record,status:nextStatus}):record)}):current);try{const response=await fetch("/api/admin/library/"+encodeURIComponent(item.id),{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({status:nextStatus})});const data=await response.json();if(!response.ok)throw new Error(data.error??"Durum güncellenemedi.");setMessage(item.id+" kaydının durumu güncellendi.");await loadCatalog();}catch(error){setCatalog((current)=>current?({...current,records:current.records.map((record)=>record.id===item.id?({...record,status:previous}):record)}):current);setMessage(error instanceof Error?error.message:"Durum güncellenemedi.");}}
  async function createRecord(event:React.FormEvent<HTMLFormElement>){event.preventDefault();setSaving(true);setMessage("");try{const response=await fetch("/api/admin/library",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(draft)});const data=await response.json();if(!response.ok)throw new Error(data.error??"Kayıt oluşturulamadı.");setMessage("Kayıt oluşturuldu ve GitHub feature branch üzerine kaydedildi.");setShowCreate(false);setDraft({title:"",title_tr:"",domain:"research-lab",record_type:"research-dossier",collection:"science",owner:"PLURIBUS",summary:"",evidence_label:"hypothesis",content:""});await loadCatalog();}catch(error){setMessage(error instanceof Error?error.message:"Kayıt oluşturulamadı.");}finally{setSaving(false);}}
  async function logout(){
    await fetch("/api/admin/logout",{method:"POST"});
    setAuthenticated(false);setCatalog(null);setMessage("Oturum kapatıldı.");
  }

  const records=useMemo(()=>catalog?.records??[],[catalog]);
  const filtered=useMemo(()=>records.filter((item)=>{
    const term=query.trim().toLocaleLowerCase("tr-TR").normalize("NFKD").replace(/[\\u0300-\\u036f]/g,"");
    const searchable=[item.id,item.title,item.title_tr??"",item.summary??""].join(" ").toLocaleLowerCase("tr-TR").normalize("NFKD").replace(/[\\u0300-\\u036f]/g,"");
    const matchesText=!term||searchable.includes(term);
    return matchesText&&(status==="all"||item.status===status)&&(domain==="all"||item.domain===domain)&&(recordType==="all"||item.record_type===recordType)&&(evidence==="all"||((item as RecordItem & {evidence_label?:string}).evidence_label??"unknown")===evidence);
  }),[records,query,status,domain,recordType,evidence]);
  const activeCount=records.filter((item)=>!["published","archived"].includes(item.status)).length;

  return <main className="admin-shell library-shell">
    <header className="admin-top"><Link href="/">P. <span>PLURIBUS Journal</span></Link><span>LIBRARY / PRIVATE WORKSPACE</span></header>
    {!authenticated?<section className="admin-login">
      <p className="eyebrow">RESTRICTED ACCESS / LIBRARY</p><h1>Gelişim<br/>merkezi.</h1>
      <p className="admin-muted">PLURIBUS Library kayıtlarına erişmek için yönetici oturumu aç.</p>
      <form onSubmit={login}><label htmlFor="library-password">Yönetici parolası</label><input id="library-password" type="password" autoComplete="current-password" value={password} onChange={(event)=>setPassword(event.target.value)} required/><button disabled={busy}>{busy?"Kontrol ediliyor…":"Giriş yap"}</button></form>
      {message&&<p className="admin-message" role="status">{message}</p>}
    </section>:<section className="library-workspace">
      <div className="admin-heading">
        <div><p className="eyebrow">KNOWLEDGE & DEVELOPMENT ENVIRONMENT · v{catalog?.version??"—"}</p><h1>Library çalışma alanı</h1><p className="admin-muted">Araştırmaları, deneyleri ve yetenek geliştirme kayıtlarını tek merkezden izle.</p></div>
        <div className="library-actions"><Link className="library-outline" href="/admin">Editoryal masaya dön</Link><button className="admin-logout" onClick={logout}>Oturumu kapat</button></div>
      </div>
      {catalog&&<>
        <div className="library-stats">
          <article><span>TOPLAM KAYIT</span><strong>{records.length}</strong></article>
          <article><span>AKTİF ÇALIŞMA</span><strong>{activeCount}</strong></article>
          <article><span>ARAŞTIRMA ALANI</span><strong>{catalog.domains.length}</strong></article>
          <article><span>KATALOG SÜRÜMÜ</span><strong>{catalog.version}</strong></article>
        </div>
        <div className="library-domain-grid">{catalog.domains.map((item)=><article key={item.id}><span>{item.id.toUpperCase().replaceAll("-"," / ")}</span><h2>{item.name}</h2><p>{item.purpose}</p></article>)}</div>
        <div className="library-record-heading"><div><p className="eyebrow">RECORD REGISTRY</p><h2>Kayıtlar <span>{filtered.length}</span></h2></div>
          <button type="button" className="library-create-button" onClick={()=>setShowCreate((value)=>!value)}>+ Yeni kayıt</button>
          <a href="https://github.com/Tzolkin-13/pluribus-journal/blob/main/library/catalog.json" target="_blank" rel="noreferrer">Kataloğu GitHub&apos;da aç ↗</a>
        </div>
        {showCreate&&<form className="library-create-form" onSubmit={createRecord}><div className="library-create-head"><div><p className="eyebrow">NEW KNOWLEDGE RECORD</p><h3>Yeni Library kaydı</h3></div><button type="button" className="library-cancel" onClick={()=>setShowCreate(false)}>Kapat</button></div><div className="library-create-grid"><label>Başlık<input required maxLength={180} value={draft.title} onChange={(e)=>setDraft({...draft,title:e.target.value})}/></label><label>Türkçe başlık<input value={draft.title_tr} onChange={(e)=>setDraft({...draft,title_tr:e.target.value})}/></label><label>Gelişim alanı<select value={draft.domain} onChange={(e)=>setDraft({...draft,domain:e.target.value})}>{catalog.domains.map((d)=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label><label>Kayıt türü<select value={draft.record_type} onChange={(e)=>setDraft({...draft,record_type:e.target.value})}>{["knowledge-record","research-dossier","experiment-record","source-record","dataset","capability-record","technical-project","editorial-asset"].map(v=><option key={v}>{v}</option>)}</select></label><label>Koleksiyon<input value={draft.collection} onChange={(e)=>setDraft({...draft,collection:e.target.value})}/></label><label>Sorumlu<input required value={draft.owner} onChange={(e)=>setDraft({...draft,owner:e.target.value})}/></label><label>Kanıt durumu<select value={draft.evidence_label} onChange={(e)=>setDraft({...draft,evidence_label:e.target.value})}>{["established","strong-evidence","active-debate","hypothesis","unknown"].map(v=><option key={v}>{v}</option>)}</select></label><label className="wide">Özet<textarea required rows={2} maxLength={1200} value={draft.summary} onChange={(e)=>setDraft({...draft,summary:e.target.value})}/></label><label className="wide">Çalışma notları / içerik (Markdown)<textarea required rows={7} value={draft.content} onChange={(e)=>setDraft({...draft,content:e.target.value})}/></label></div><p className="library-form-note">Kayıt ilk olarak Gelen (inbox) durumunda oluşturulur. Kayıt eklenmesi doğruluk veya yayın onayı değildir.</p><button disabled={saving}>{saving?"Kaydediliyor…":"Kayıt oluştur"}</button></form>}
        <div className="library-filters">
          <input aria-label="Kayıtlarda ara" placeholder="Başlık, kimlik veya özet ara…" value={query} onChange={(event)=>setQuery(event.target.value)}/>
          <select aria-label="Duruma göre filtrele" value={status} onChange={(event)=>setStatus(event.target.value)}><option value="all">Tüm durumlar</option>{catalog.record_states.map((value)=><option key={value} value={value}>{statusLabels[value]??value}</option>)}</select>
          <select aria-label="Kayıt türüne göre filtrele" value={recordType} onChange={(event)=>setRecordType(event.target.value)}><option value="all">Tüm kayıt türleri</option>{["knowledge-record","research-dossier","experiment-record","source-record","dataset","capability-record","technical-project","editorial-asset"].map((value)=><option key={value} value={value}>{value}</option>)}</select>
          <select aria-label="Kanıt durumuna göre filtrele" value={evidence} onChange={(event)=>setEvidence(event.target.value)}><option value="all">Tüm kanıt durumları</option>{["established","strong-evidence","active-debate","hypothesis","unknown"].map((value)=><option key={value} value={value}>{value}</option>)}</select>
          <div className="library-domain-filter" role="group" aria-label="Çalışma alanına göre filtrele"><button type="button" className={domain==="all"?"active":""} aria-pressed={domain==="all"} onClick={()=>setDomain("all")}>Tüm alanlar</button>{catalog.domains.map((item)=><button type="button" key={item.id} className={domain===item.id?"active":""} aria-pressed={domain===item.id} onClick={()=>setDomain(item.id)}>{item.name}</button>)}</div>
        </div>
        <div className="library-record-list">{filtered.map((item)=><article className="library-record" key={item.id}>
          <div className="library-record-id">{item.id}<span className={"library-status status-"+item.status}>{statusLabels[item.status]??item.status}</span><label className="library-status-control">Durumu<select aria-label={"Durumu değiştir: "+item.id} value={item.status} onChange={(e)=>void updateStatus(item,e.target.value)}><option value={item.status}>{statusLabels[item.status]??item.status}</option>{(catalog.workflow.status_transitions[item.status]??[]).map((next)=><option key={next} value={next}>{statusLabels[next]??next}</option>)}</select></label></div>
          <div className="library-record-main"><h3>{item.title_tr??item.title}</h3><p>{item.summary??"Bu kayıt için henüz özet eklenmedi."}</p><div className="library-record-meta">{domainLabels[item.domain]??item.domain} · {item.record_type} · {(item.languages??[]).join(" / ")}</div>{item.editorial_note&&<small>{item.editorial_note}</small>}</div>
          {item.path?<Link className="library-open" href={"/library/"+encodeURIComponent(item.id)}>Kaydı incele →</Link>:<span className="library-open muted">Dosya yolu yok</span>}
        </article>)}
        {!filtered.length&&<div className="library-empty"><h3>Eşleşen kayıt bulunamadı.</h3><p>Arama terimini veya filtreleri değiştir.</p></div>}</div>
        <p className="library-footnote">Bu paneldeki kayıt ve durum değişiklikleri GitHub feature branch üzerine yazılır. Kayıtların varlığı doğruluk veya yayın onayı anlamına gelmez.</p>
      </>}
      {message&&<p className="admin-message" role="status">{message}</p>}
    </section>}
    <footer className="admin-footer">PLURIBUS JOURNAL LIBRARY · INTERNAL DEVELOPMENT ONLY</footer>
  </main>;
}
