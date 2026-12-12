import type { Metadata } from "next";
import Link from "next/link";
import {
  getPublishedSpecialTopics,
  getTodayIstanbulIso,
  getUpcomingSpecialTopics,
} from "@/lib/specials";
import { buildOgImageUrl } from "@/lib/og";
import JsonLd from "@/components/JsonLd";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  SITE_URL,
} from "@/lib/seo";
import SpecialWhatsappShareBar from "@/components/SpecialWhatsappShareBar";
import { ArrowRight, Calendar, Clock, FileSearch } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title:
    "Özel Adli Finans & Stratejik İnceleme Dosyaları | Special Forensic Dossiers",
  description:
    "Türkiye ve küresel finans sistemi, Varlık Barışı, Sayıştay (5.507 rapor) denetimi, kara para aklama, yargı/bürokrasi ve kayıt dışı sermaye akımları üzerine etkileşimli özel dosyalar.",
  path: "/ozel-konular",
  ogCategory: "ÖZEL DOSYALAR ARŞİVİ",
});

export default function OzelKonularPage() {
  const today = getTodayIstanbulIso();
  const published = getPublishedSpecialTopics();
  const upcoming = getUpcomingSpecialTopics();

  return (
    <div className="space-y-8">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "T2SAIM Özel İnceleme Dosyaları Arşivi",
          url: `${SITE_URL}/ozel-konular`,
          inLanguage: ["tr-TR", "en-US"],
          isPartOf: { "@id": `${SITE_URL}/#website` },
        }}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Ana Sayfa", path: "/" },
          { name: "Özel Konular", path: "/ozel-konular" },
        ])}
      />
      <section className="bg-white border border-[#e2dfd7] rounded-xl p-6 sm:p-8 shadow-sm">
        <div className="inline-flex items-center gap-2 text-xs font-mono text-[#8b1e3f] font-bold mb-2">
          <FileSearch className="w-4 h-4" />
          <span>ÖZEL KONULAR ARŞİVİ VE GÜNLÜK YAYIN TAKVİMİ · {today}</span>
        </div>
        <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#121417]">
          Derinlemesine Özel Konu Dosyaları
        </h1>
        <p className="text-sm sm:text-base text-[#4a5568] mt-2 leading-relaxed">
          Kamu maliyesi, yargı ve bürokrasi dönüşümü, kayıt dışı sermaye akımları ve finansal suçlar üzerine hazırlanan etkileşimli özel inceleme dosyaları her gün bir yeni başlıkla burada yayımlanır.
        </p>
      </section>

      {/* Yayında Olanlar */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#e2dfd7] pb-2">
          <h2 className="font-serif-editorial text-xl font-bold text-[#1e3a5f]">
            Yayındaki Özel Dosyalar ({published.length})
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {published.map((item) => (
            <article
              key={item.slug}
              className="group bg-white border border-[#e2dfd7] rounded-xl overflow-hidden hover:border-[#1e3a5f] transition-colors flex flex-col justify-between shadow-sm"
            >
              <div>
                <Link href={item.route} className="block overflow-hidden border-b border-[#efede7]">
                  <img
                    src={buildOgImageUrl({
                      title: item.title,
                      summary: item.summary,
                      date: item.publishDate,
                      category: "ÖZEL DOSYA",
                    })}
                    alt={item.title}
                    className="w-full aspect-[1200/630] object-cover group-hover:scale-[1.01] transition-transform"
                    loading="lazy"
                  />
                </Link>
                <div className="p-5 pb-2 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#8b1e3f] font-semibold">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{item.publishDate}</span>
                    </div>
                    <SpecialWhatsappShareBar
                      title={item.title}
                      summary={item.summary}
                      publishDate={item.publishDate}
                      route={item.route}
                      slug={item.slug}
                      fullscreenHref={item.file}
                    />
                  </div>
                  <Link href={item.route} className="block">
                    <h3 className="font-serif-editorial text-lg font-bold text-[#121417] group-hover:text-[#1e3a5f] transition-colors">
                      {item.title}
                    </h3>
                  </Link>
                  <p className="text-xs sm:text-sm text-[#4a5568] leading-relaxed">
                    {item.summary}
                  </p>
                </div>
              </div>
              <div className="mx-5 mb-5 mt-3 pt-3 border-t border-[#efede7] flex items-center justify-between text-xs font-semibold text-[#1e3a5f]">
                <Link
                  href={item.route}
                  className="inline-flex items-center gap-1.5 hover:text-[#8b1e3f] transition-colors"
                >
                  <span>Dosyayı Aç</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Planlanan Günlük Yayın Takvimi */}
      {upcoming.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#e2dfd7] pb-2">
            <h2 className="font-serif-editorial text-xl font-bold text-[#64748b]">
              Planlanan Günlük Yayın Takvimi ({upcoming.length} Gün)
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {upcoming.map((item) => (
              <div
                key={item.slug}
                className="bg-[#faf9f6] border border-[#e2dfd7] rounded-xl p-4 flex items-start justify-between gap-3"
              >
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#1e3a5f] font-semibold mb-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Yayın Tarihi: {item.publishDate}</span>
                  </div>
                  <h3 className="font-serif-editorial text-base font-bold text-[#374151]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#64748b] mt-1">{item.summary}</p>
                </div>
                <span className="shrink-0 text-[10px] font-mono px-2 py-0.5 rounded bg-[#efede7] text-[#64748b] font-semibold">
                  SIRADA
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
