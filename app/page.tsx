"use client";

import { useState } from "react";

type Language = "TR" | "EN";

const copy = {
  TR: {
    issue: "BAĞIMSIZ DİJİTAL DERGİ · SAYI 001",
    nav: ["Bilim", "Teoriler", "Matematik", "Finans", "Kültür", "Arşiv"],
    eyebrow: "MERAKIN SINIRLARINDA",
    headline: "Bilinenin\nötesine bak.",
    intro:
      "Bilimden düşünceye, matematikten medeniyetlere. Dünyayı anlamak için disiplinler arasında yeni bağlantılar kuruyoruz.",
    explore: "Keşfet",
    latest: "EDİTÖRÜN SEÇİMİ",
    latestTitle: "Fikirlerin kesiştiği yerde",
    latestText:
      "PLURIBUS Journal, karmaşık sorulara tek bir pencereden bakmayı reddeder. Kanıtı, yorumu ve henüz sınanmamış fikirleri birbirinden ayırarak keşfe alan açar.",
    read: "Yayın ilkelerimizi oku",
    sections: "KEŞİF ALANLARI",
    sectionTitle: "Tek bir dünya. Birçok mercek.",
    sectionText: "Her disiplin, büyük resmin başka bir parçasını gösterir.",
    cards: [
      ["01", "Bilim", "Evreni anlamak için sorular sor."],
      ["02", "Teoriler", "Fikirleri kanıtla ve eleştirel düşünceyle sınayalım."],
      ["03", "Matematik", "Düzenin, örüntülerin ve olasılığın dili."],
      ["04", "Finans", "Ekonominin görünür ve görünmez dinamikleri."],
      ["05", "Antik Uygarlıklar", "Geçmişin bilgisi, bugünün soruları."],
      ["06", "Kültür & Sanat", "Kitaplar, sinema ve insan deneyimi."],
    ],
    principle: "YAYIN YAKLAŞIMIMIZ",
    principleTitle: "Merak özgür.\nYöntem titiz.",
    principleText:
      "Doğrulanmış bulguları hipotezlerden ayırırız. Her iddia kaynağıyla, her belirsizlik açıkça sunulur. Fikirler tartışmaya açıktır; gerçekler kanıta bağlıdır.",
    principles: ["Kaynak gösteririz", "Belirsizliği saklamayız", "Eleştirel düşünceyi teşvik ederiz"],
    footer: "Fikirlerin sınırı yok. Kanıtın standardı var.",
    subscribe: "Yeni keşiflerden haberdar ol",
    email: "E-posta adresin",
    soon: "ÇOK YAKINDA",
  },
  EN: {
    issue: "INDEPENDENT DIGITAL JOURNAL · ISSUE 001",
    nav: ["Science", "Theories", "Mathematics", "Finance", "Culture", "Archive"],
    eyebrow: "AT THE EDGE OF CURIOSITY",
    headline: "Look beyond\nthe known.",
    intro:
      "From science to philosophy, mathematics to civilizations. We connect ideas across disciplines to understand our world.",
    explore: "Explore",
    latest: "EDITOR'S NOTE",
    latestTitle: "Where ideas intersect",
    latestText:
      "PLURIBUS Journal refuses to view complex questions through a single lens. We make room for discovery by distinguishing evidence, interpretation and ideas yet to be tested.",
    read: "Read our editorial principles",
    sections: "FIELDS OF DISCOVERY",
    sectionTitle: "One world. Many lenses.",
    sectionText: "Every discipline reveals another piece of the bigger picture.",
    cards: [
      ["01", "Science", "Ask better questions about the universe."],
      ["02", "Theories", "Test ideas through evidence and critical thought."],
      ["03", "Mathematics", "The language of patterns, order and possibility."],
      ["04", "Finance", "The visible and invisible forces of the economy."],
      ["05", "Ancient Civilizations", "Knowledge from the past, questions for today."],
      ["06", "Culture & Arts", "Books, cinema and the human experience."],
    ],
    principle: "OUR EDITORIAL APPROACH",
    principleTitle: "Curiosity is free.\nMethod is rigorous.",
    principleText:
      "We distinguish verified findings from hypotheses. Every claim is sourced; every uncertainty is made explicit. Ideas are open to debate; facts answer to evidence.",
    principles: ["We cite our sources", "We disclose uncertainty", "We encourage critical thinking"],
    footer: "No limits to ideas. A standard for evidence.",
    subscribe: "Stay curious",
    email: "Your email address",
    soon: "COMING SOON",
  },
};

export default function Home() {
  const [language, setLanguage] = useState<Language>("TR");
  const t = copy[language];

  return (
    <main>
      <div className="topline">
        <span>{t.issue}</span>
        <span>İZMİR · GLOBAL</span>
      </div>

      <header className="header wrap">
        <a className="brand" href="#" aria-label="PLURIBUS Journal home">
          <span className="brand-mark">P.</span>
          <span className="brand-name">PLURIBUS <i>Journal</i></span>
        </a>
        <nav className="nav" aria-label="Main navigation">
          {t.nav.map((item, index) => (
            <a key={item} href={index === 5 ? "#principles" : "#explore"}>{item}</a>
          ))}
        </nav>
        <button className="language" onClick={() => setLanguage(language === "TR" ? "EN" : "TR")} aria-label="Switch language">
          {language === "TR" ? "EN ↗" : "TR ↗"}
        </button>
      </header>

      <section className="hero wrap">
        <div className="hero-copy">
          <p className="eyebrow"><span className="gold-dot" />{t.eyebrow}</p>
          <h1>{t.headline.split("\n").map((line) => <span key={line}>{line}</span>)}</h1>
          <p className="hero-intro">{t.intro}</p>
          <a className="text-link" href="#explore">{t.explore} <span>↗</span></a>
        </div>
        <div className="hero-art" aria-label="Abstract orbital illustration">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit orbit-three" />
          <div className="core"><span>知</span></div>
          <span className="orbit-label label-a">IDEAS / 001</span>
          <span className="orbit-label label-b">KNOWLEDGE IN MOTION</span>
          <span className="star star-a">✳</span>
          <span className="star star-b">✳</span>
        </div>
        <div className="hero-bottom"><span>01 — 06</span><span>BEYOND THE KNOWN</span><span>SCROLL TO EXPLORE ↓</span></div>
      </section>

      <section className="editorial">
        <div className="wrap editorial-grid">
          <p className="eyebrow">{t.latest}</p>
          <div>
            <h2>{t.latestTitle}</h2>
            <p className="editorial-text">{t.latestText}</p>
            <a className="text-link" href="#principles">{t.read} <span>↗</span></a>
          </div>
          <div className="editorial-number">P<span>/</span>001</div>
        </div>
      </section>

      <section className="explore wrap" id="explore">
        <div className="section-heading">
          <div><p className="eyebrow">{t.sections}</p><h2>{t.sectionTitle}</h2></div>
          <p>{t.sectionText}</p>
        </div>
        <div className="topic-grid">
          {t.cards.map(([number, title, description], index) => (
            <a className="topic-card" href={'/category/' + ["science", "theories", "mathematics", "finance", "ancient-civilizations", "popular-culture"][index]} key={number}>
              <div className={"topic-art art-" + index}><span>{["◌", "⌘", "∑", "◈", "⌖", "✳"][index]}</span></div>
              <div className="topic-meta"><span>{number} / 06</span><span>↗</span></div>
              <h3>{title}</h3>
              <p>{description}</p>
            </a>
          ))}
        </div>
      </section>

      <section className="principles" id="principles">
        <div className="wrap principles-grid">
          <div><p className="eyebrow"><span className="gold-dot" />{t.principle}</p><h2>{t.principleTitle.split("\n").map((line) => <span key={line}>{line}</span>)}</h2></div>
          <div className="principles-copy"><p>{t.principleText}</p><ul>{t.principles.map((item) => <li key={item}><span>✳</span>{item}</li>)}</ul></div>
        </div>
      </section>

      <footer className="footer wrap">
        <div className="footer-main">
          <a className="brand footer-brand" href="#"><span className="brand-mark">P.</span><span className="brand-name">PLURIBUS <i>Journal</i></span></a>
          <p>{t.footer}</p>
          <span className="coming">{t.soon}</span>
        </div>
        <div className="footer-bottom"><span>© 2026 PLURIBUS JOURNAL</span><span>BEYOND THE KNOWN.</span><span>TR / EN</span></div>
      </footer>
    </main>
  );
}
