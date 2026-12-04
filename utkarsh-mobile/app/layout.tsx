import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Overpass, Overpass_Mono } from "next/font/google";
import { Header } from "@/components/shell/Header";
import { Footer } from "@/components/shell/Footer";
import { Assistant } from "@/components/shell/Assistant";
import { Toaster } from "@/components/shell/Toaster";
import { THEME_SCRIPT } from "@/components/shell/theme";
import "./globals.css";

const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-cormorant", display: "swap" });
const ui = Overpass({ subsets: ["latin"], variable: "--font-overpass", display: "swap" });
const mono = Overpass_Mono({ subsets: ["latin"], variable: "--font-overpass-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "UtkarshMobile: prepaid 5G, one route per line", template: "%s · UtkarshMobile" },
  description: "Prepaid 5G wireless with a plan per line, no contract and no credit check. Check coverage, bring your phone, activate, refill and manage your account. Demo build with sample data.",
  applicationName: "UtkarshMobile",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#efebe3" },
    { media: "(prefers-color-scheme: dark)", color: "#12110e" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${ui.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Header />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <Footer />
        <Assistant />
        <Toaster />
      </body>
    </html>
  );
}
