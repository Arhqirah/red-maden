import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Red Maden – Butik",
  description: "Dashboard for butikker der sælger overskudsmad",
};

// Skriften (Plus Jakarta Sans) hostes selv via @fontsource – ingen kald til Google
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="da">
      <body>{children}</body>
    </html>
  );
}
