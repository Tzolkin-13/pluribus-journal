export type Locale = "tr" | "en";

export type Category = {
  slug: string;
  title: Record<Locale, string>;
  description: Record<Locale, string>;
};

export type Article = {
  slug: string;
  category: string;
  date: string;
  author: string;
  readingMinutes: number;
  featured: boolean;
  title: Record<Locale, string>;
  excerpt: Record<Locale, string>;
  content: Record<Locale, string[]>;
  sources: { label: string; url: string }[];
  status: "published" | "draft";
};

export const categories: Category[] = [
  { slug: "science", title: { tr: "Bilim", en: "Science" }, description: { tr: "Doğayı, evreni ve yaşamı anlamaya yönelik araştırmalar.", en: "Research that helps us understand nature, the universe and life." } },
  { slug: "theories", title: { tr: "Teoriler", en: "Theories" }, description: { tr: "Fikirler, modeller ve eleştirel değerlendirmeler.", en: "Ideas, models and critical examinations." } },
  { slug: "mathematics", title: { tr: "Matematik", en: "Mathematics" }, description: { tr: "Örüntüler, yapılar ve matematiksel düşünce.", en: "Patterns, structures and mathematical thought." } },
  { slug: "finance", title: { tr: "Finans", en: "Finance" }, description: { tr: "Piyasalar, ekonomi ve finansal sistemler.", en: "Markets, economics and financial systems." } },
  { slug: "popular-culture", title: { tr: "Popüler Kültür", en: "Popular Culture" }, description: { tr: "Kitaplar, sinema ve çağdaş kültür.", en: "Books, cinema and contemporary culture." } },
  { slug: "books", title: { tr: "Kitaplar", en: "Books" }, description: { tr: "Eserler, yazarlar ve düşünce tarihi.", en: "Works, authors and the history of ideas." } },
  { slug: "cinema", title: { tr: "Sinema", en: "Cinema" }, description: { tr: "Filmler, anlatı ve görsel kültür.", en: "Films, storytelling and visual culture." } },
  { slug: "ancient-civilizations", title: { tr: "Antik Uygarlıklar", en: "Ancient Civilizations" }, description: { tr: "Geçmiş toplumlar ve arkeolojik miras.", en: "Past societies and archaeological heritage." } },
];

// Only articles with status "published" are exposed publicly.
// Drafts remain in the source until an editorial workflow is connected.
export const articles: Article[] = [];

export function getCategory(slug: string) {
  return categories.find((category) => category.slug === slug);
}

export function getPublishedArticles(categorySlug?: string) {
  return articles.filter(
    (article) =>
      article.status === "published" &&
      (!categorySlug || article.category === categorySlug),
  );
}
