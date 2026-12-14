import type { Metadata } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import { currentTheme } from "./_lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "PreVita", template: "%s · PreVita" },
  description: "PreVita, saúde ocupacional. Um produto SIGAF.",
  robots: { index: false, follow: false },
};

// Tipo de letra da marca. O next/font descarrega-o no build e serve-o daqui (sem pedidos ao Google no browser).
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export default async function RootLayout({ children }: { readonly children: ReactNode }) {
  const theme = await currentTheme();
  return (
    <html lang="pt" className={inter.variable} data-theme={theme}>
      <body>{children}</body>
    </html>
  );
}
