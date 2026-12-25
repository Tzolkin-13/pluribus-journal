import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PLURIBUS Journal — Beyond the Known",
  description:
    "A journal exploring science, mathematics, finance, ancient civilizations and the ideas connecting them.",
  metadataBase: new URL("https://pluribus-journal.vercel.app"),
  openGraph: {
    title: "PLURIBUS Journal — Beyond the Known",
    description: "Ideas without borders. Evidence without compromise.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
