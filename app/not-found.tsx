import Link from "next/link";

export default function NotFound() {
  return (
    <main className="not-found">
      <span className="eyebrow">404 / NOT FOUND</span>
      <h1>Bu sayfa henüz<br />bulunamadı.</h1>
      <p>Aradığın içerik taşınmış veya henüz yayımlanmamış olabilir.</p>
      <Link className="text-link" href="/">Ana sayfaya dön ↗</Link>
    </main>
  );
}
