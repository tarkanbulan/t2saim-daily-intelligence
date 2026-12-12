import type { Metadata } from "next";
import { Inter, Newsreader } from "next/font/google";
import Link from "next/link";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/next";
import ReaderDzvWidget from "../components/ReaderDzvWidget";
import SiteHeader from "../components/SiteHeader";
import MissionBanner from "../components/MissionBanner";
import GoogleAnalytics from "../components/GoogleAnalytics";
import JsonLd from "../components/JsonLd";
import {
  buildOrganizationAndWebsiteJsonLd,
  DEFAULT_KEYWORDS,
  SITE_NAME_TR,
  SITE_URL,
} from "../lib/seo";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-serif" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default:
      "T2SAIM Günlük Stratejik İstihbarat | Daily Strategic Intelligence & OSINT Radar",
    template: "%s | T2SAIM",
  },
  description:
    "Türkiye ve küresel sistem odaklı açık kaynak istihbarat (OSINT), 28 deniz boğazı uydu AIS, 8 cephe çatışma haritası, OFAC/FinCEN yaptırım radarı ve 23 ülke makro-adli EWS takvimi. Non-profit open-source intelligence & 23-country early warning platform.",
  keywords: DEFAULT_KEYWORDS,
  authors: [{ name: "T2SAIM OSINT Council", url: SITE_URL }],
  creator: "T2SAIM OSINT Council",
  publisher: SITE_NAME_TR,
  alternates: {
    canonical: "/",
    languages: {
      "tr-TR": "/",
      "en-US": "/en",
      "x-default": "/",
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
  openGraph: {
    type: "website",
    locale: "tr_TR",
    alternateLocale: ["en_US"],
    url: SITE_URL,
    siteName: SITE_NAME_TR,
    title: "T2SAIM Günlük Stratejik İstihbarat & Küresel Kriz Radarı",
    description:
      "28 Deniz Boğazı Uydu AIS · 8 Cephe Çatışma Haritası · OFAC/FinCEN Yaptırım & Türkiye Adli Finans Radarı · 23 Ülke EWS Takvimi.",
  },
  twitter: {
    card: "summary_large_image",
    title: "T2SAIM Günlük Stratejik İstihbarat & Küresel Kriz Radarı",
    description:
      "28 Deniz Boğazı Uydu AIS · 8 Cephe Çatışma Haritası · Yaptırım & Adli Finans Radarı · 23 Ülke EWS Takvimi.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="tr"
      suppressHydrationWarning
      className={`${inter.variable} ${newsreader.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('site_theme')==='dark'){document.documentElement.classList.add('dark');}}catch(e){}",
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col">
        <JsonLd data={buildOrganizationAndWebsiteJsonLd()} />
        <SiteHeader />

        <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-6 py-4 sm:py-8">
          <MissionBanner />
          {children}
        </main>

        <footer className="border-t border-[#e2dfd7] bg-white mt-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-[#64748b]">
            <p>
              T2SAIM Günlük Stratejik İstihbarat Bülteni · Çift Katmanlı Durumsal Mimari ·{" "}
              <Link href="/katki-ve-elestiri" className="underline hover:text-[#8b1e3f]">
                Hata Bildir / Eleştiri &amp; Öneri
              </Link>{" "}
              ·{" "}
              <Link href="/en" className="underline hover:text-[#1e3a5f]">
                English Edition
              </Link>{" "}
              ·{" "}
              <a href="/sitemap.xml" className="underline hover:text-[#1e3a5f]">
                Sitemap
              </a>{" "}
              ·{" "}
              <a href="/llms.txt" className="underline hover:text-[#1e3a5f]">
                llms.txt
              </a>
            </p>
            <p className="font-mono">
              Her gün 07:00 UTC+3 veri kesimiyle güncellenir · VERITAS PER SE
            </p>
          </div>
        </footer>
        <ReaderDzvWidget />
        <SpeedInsights />
        <Analytics />
        <GoogleAnalytics />
      </body>
    </html>
  );
}
