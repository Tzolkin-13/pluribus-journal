import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { articles, getCategory } from "@/lib/journal";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return articles.filter((article) => article.status === "published").map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = articles.find((item) => item.slug === slug && item.status === "published");
  return article ? { title: article.title.tr + " | PLURIBUS Journal", description: article.excerpt.tr } : {};
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = articles.find((item) => item.slug === slug && item.status === "published");
  if (!article) notFound();
  const category = getCategory(article.category);

  return (
    <main className="subpage article-page">
      <header className="subpage-header">
        <Link className="back-link" href="/">← PLURIBUS Journal</Link>
        <span className="eyebrow">{category?.title.tr ?? "JOURNAL"} / {article.date}</span>
        <h1>{article.title.tr}</h1>
        <p>{article.excerpt.tr}</p>
        <div className="article-byline">{article.author} · {article.readingMinutes} dk okuma</div>
      </header>
      <article className="article-body">
        {article.content.tr.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        {article.sources.length > 0 && (
          <section className="sources">
            <h2>Kaynakça</h2>
            <ol>{article.sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.label} ↗</a></li>)}</ol>
          </section>
        )}
        <p className="editorial-disclaimer">Editoryal not: Olgular, yorumlar ve hipotezler ayrı değerlendirilir. Kaynak ve belirsizlik bilgileri içerik bazında sunulur.</p>
      </article>
    </main>
  );
}
