import type { Metadata } from "next";
import { Inter, Newsreader } from "next/font/google";
import Link from "next/link";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/next";
import ReaderDzvWidget from "../components/ReaderDzvWidget";
import BilingualToggle from "../components/BilingualToggle";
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
    <html lang="tr" className={`${inter.variable} ${newsreader.variable}`}>
      <body className="min-h-screen flex flex-col">
        <header className="border-b border-[#e2dfd7] bg-white/95 backdrop-blur sticky top-0 z-30">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <Link href="/" className="group flex flex-col">
              <span className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.18em] text-[#8b1e3f] font-semibold">
                T2SAIM · OSINT &amp; STRATEJİK ÖNGÖRÜ
              </span>
              <span className="font-serif-editorial text-xl sm:text-3xl font-bold text-[#1e3a5f] group-hover:opacity-85 transition-opacity">
                Günlük Stratejik İstihbarat
              </span>
              <span className="font-serif-editorial italic text-xs sm:text-sm tracking-wide mt-0.5">
                <span className="text-[#8b1e3f]">In memoriam</span>{" "}
                <span className="text-[#1e3a5f] font-semibold">Erkut Ersoy</span>{" "}
                <span className="text-[#8b1e3f]">— cum reverentia et gratitudine</span>
              </span>
            </Link>

            <nav className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs font-mono">
              <Link
                href="/"
                className="px-3 py-1.5 rounded-lg bg-[#f3f1eb] hover:bg-[#e7e4dc] text-[#1e3a5f] font-semibold transition-colors"
              >
                Günlük Brifing
              </Link>
              <Link
                href="/lm4-adli"
                className="px-3 py-1.5 rounded-lg bg-[#fdf2f4] hover:bg-[#fbe3e8] text-[#8b1e3f] border border-[#f5c6d0] font-semibold transition-colors"
              >
                LM-4 Adli Medya
              </Link>
              <Link
                href="/yaptirim-radari"
                className="px-3 py-1.5 rounded-lg bg-[#fef3c7] hover:bg-[#fde68a] text-[#92400e] border border-[#fcd34d] font-semibold transition-colors"
              >
                Yaptırım Radarı
              </Link>
              <Link
                href="/bogaz-radari"
                className="px-3 py-1.5 rounded-lg bg-[#e0f2fe] hover:bg-[#bae6fd] text-[#075985] border border-[#7dd3fc] font-semibold transition-colors"
              >
                Boğaz Radarı
              </Link>
              <Link
                href="/catisma-haritasi"
                className="px-3 py-1.5 rounded-lg bg-[#fee2e2] hover:bg-[#fecaca] text-[#991b1b] border border-[#fca5a5] font-semibold transition-colors"
              >
                Çatışma Haritası
              </Link>
              <Link
                href="/ews-takvim"
                className="px-3 py-1.5 rounded-lg bg-[#1e3a5f] hover:bg-[#162c48] text-white font-semibold transition-colors"
              >
                EWS 23 Ülke Takvimi
              </Link>
              <Link
                href="/radar-akisi"
                className="px-3 py-1.5 rounded-lg bg-[#ecfdf5] hover:bg-[#d1fae5] text-[#065f46] border border-[#6ee7b7] font-semibold transition-colors"
              >
                Canlı Akış
              </Link>
              <Link
                href="/ozel-konular"
                className="px-3 py-1.5 rounded-lg bg-[#8b1e3f] hover:bg-[#701631] text-white font-semibold transition-colors"
              >
                Özel Konular
              </Link>
              <BilingualToggle />
            </nav>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-6 py-6 sm:py-8">
          {children}
        </main>

        <footer className="border-t border-[#e2dfd7] bg-white mt-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-[#64748b]">
            <p>
              T2SAIM Günlük Stratejik İstihbarat Bülteni · Çift Katmanlı Durumsal Mimari
            </p>
            <p className="font-mono">
              Her gün 07:00 UTC+3 veri kesimiyle güncellenir · VERITAS PER SE
            </p>
          </div>
        </footer>
        <ReaderDzvWidget />
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  );
}
