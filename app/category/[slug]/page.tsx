import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categories, getCategory, getPublishedArticles } from "@/lib/journal";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return categories.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategory(slug);
  if (!category) return {};
  return {
    title: category.title.tr + " | PLURIBUS Journal",
    description: category.description.tr,
  };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const category = getCategory(slug);
  if (!category) notFound();

  const entries = getPublishedArticles(slug);

  return (
    <main className="subpage">
      <header className="subpage-header">
        <Link className="back-link" href="/">← PLURIBUS Journal</Link>
        <span className="eyebrow">EDITORIAL COLLECTION / {slug.toUpperCase()}</span>
        <h1>{category.title.tr}</h1>
        <p>{category.description.tr}</p>
      </header>
      <section className="subpage-content">
        <div className="subpage-kicker">YAYIN ARŞİVİ · {String(entries.length).padStart(2, "0")}</div>
        {entries.length ? (
          <div className="article-list">
            {entries.map((article) => (
              <Link className="article-row" href={`/article/${article.slug}`} key={article.slug}>
                <span>{article.date}</span>
                <strong>{article.title.tr}</strong>
                <span>{article.readingMinutes} dk ↗</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <span className="empty-symbol">✳</span>
            <h2>İlk dosya hazırlanıyor.</h2>
            <p>Bu alandaki içerikler kaynak kontrolü ve editoryal değerlendirme tamamlandığında yayımlanacak.</p>
            <span className="empty-note">EVIDENCE FIRST · EDITORIAL REVIEW</span>
          </div>
        )}
      </section>
    </main>
  );
}
