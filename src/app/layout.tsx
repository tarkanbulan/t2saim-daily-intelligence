import type { Metadata } from "next";
import { Inter, Newsreader } from "next/font/google";
import Link from "next/link";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/next";
import ReaderDzvWidget from "../components/ReaderDzvWidget";
import SiteHeader from "../components/SiteHeader";
import MissionBanner from "../components/MissionBanner";
import GoogleAnalytics from "../components/GoogleAnalytics";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-serif" });

export const metadata: Metadata = {
  metadataBase: new URL("https://t2saim-daily-intelligence.vercel.app"),
  title: "T2SAIM Günlük Stratejik İstihbarat Brifingi",
  description:
    "Türkiye ve küresel sistem odaklı günlük açık kaynak (OSINT), 28 deniz boğazı uydu AIS, 8 cephe çatışma haritası, OFAC/FinCEN/Türkiye hukuk radarı ve EWS 23 ülke takvimi.",
  openGraph: {
    type: "website",
    locale: "tr_TR",
    url: "https://t2saim-daily-intelligence.vercel.app",
    siteName: "Günlük Stratejik İstihbarat",
    title: "Günlük Stratejik İstihbarat & Küresel Kriz Radarı",
    description:
      "28 Deniz Boğazı Uydu AIS · 8 Cephe Çatışma Haritası · Yaptırım & Türkiye Hukuk/Tahkim · 23 Ülke EWS Takvimi.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Günlük Stratejik İstihbarat & Küresel Kriz Radarı",
    description:
      "28 Deniz Boğazı Uydu AIS · 8 Cephe Çatışma Haritası · Yaptırım & Türkiye Hukuk/Tahkim · 23 Ülke EWS Takvimi.",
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
              </Link>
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
