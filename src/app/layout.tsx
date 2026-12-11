import { AppProviders } from "@/components/providers/AppProviders";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const geist = Geist({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Cashmind — Collections & cashflow workspace",
    template: "%s · Cashmind",
  },
  description:
    "Collect payments, see cash clearly, and ask your books with role-aware AI. Multi-tenant finance operations for modern teams.",
  keywords: [
    "Cashmind",
    "finance SaaS",
    "cashflow",
    "payment collection",
    "AI copilot",
    "multi-tenant",
  ],
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/brand/mark.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/brand/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans text-ink">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
