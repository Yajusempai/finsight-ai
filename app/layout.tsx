import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "FinSight AI — Red Flag Intelligence",
  description: "Rule-based financial red flag detection with explainable, source-linked evidence from SEC EDGAR.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-slate-50 font-sans text-[14px] text-slate-900">{children}</body>
    </html>
  );
}
