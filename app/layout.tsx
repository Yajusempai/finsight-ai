import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "FinSight AI — Red Flag Intelligence",
  description: "Rule-based financial red flag detection with explainable, source-linked evidence from SEC EDGAR.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-slate-50 font-sans text-slate-900">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-baseline gap-3 px-6 py-4">
            <Link href="/" className="text-lg font-semibold text-blue-950">FinSight AI</Link>
            <span className="text-sm text-slate-500">Red Flag Intelligence</span>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
        <footer className="mx-auto max-w-6xl px-6 pb-8 text-xs text-slate-500">
          Data: SEC EDGAR XBRL (Company Facts API). Signals are prompts for further review, not conclusions of fraud or
          financial distress. Not investment advice.
        </footer>
      </body>
    </html>
  );
}
