import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Editorial Desk | PLURIBUS Journal",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
