import type { Metadata } from "next";
import { FileSearch } from "lucide-react";
import SpecialWhatsappShareBar from "@/components/SpecialWhatsappShareBar";
import SpecialDossierFrame from "@/components/SpecialDossierFrame";
import JsonLd from "@/components/JsonLd";
import { buildOgImageUrl } from "@/lib/og";
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
} from "@/lib/seo";

const TITLE = "Türkiye'nin Ekonomik, Kurumsal ve Mali İnceleme Atlası (1990–2026)";
const DESC =
  "Kamu maliyesi, belediye ve bakanlık denetimleri, kayıt dışı para trafiği, serbest yatırım fonları ve kurumsal iyileşme yol haritası. Economic & institutional audit atlas of Turkey (1990–2026).";

export const metadata: Metadata = buildPageMetadata({
  title: TITLE,
  description: DESC,
  path: "/ozel-otopsi",
  ogCategory: "EKONOMİK & KURUMSAL İNCELEME",
  ogDate: "2026-11-27",
  type: "article",
  publishedTime: "2026-11-27",
});

export default function OzelOtopsiPage() {
  const ogImg = buildOgImageUrl({
    title: TITLE,
    summary: DESC,
    date: "2026-11-27",
    category: "EKONOMİK & KURUMSAL İNCELEME",
  });
  return (
    <div className="space-y-4 sm:space-y-6">
      <JsonLd
        data={buildArticleJsonLd({
          title: TITLE,
          description: DESC,
          path: "/ozel-otopsi",
          datePublished: "2026-11-27",
          imageUrl: ogImg,
          section: "Ekonomik & Kurumsal İnceleme",
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Ana Sayfa", path: "/" },
          { name: "Özel Konular", path: "/ozel-konular" },
          { name: TITLE, path: "/ozel-otopsi" },
        ])}
      />
      <section className="bg-white border border-[#e2dfd7] rounded-xl p-4 sm:p-6 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#8b1e3f] font-bold">
            <FileSearch className="w-4 h-4 shrink-0" />
            <span>ÖZEL KONU · EKONOMİK &amp; KURUMSAL İNCELEME (1990–2026)</span>
          </div>

          <SpecialWhatsappShareBar
            title="Türkiye'nin Ekonomik, Kurumsal ve Mali İnceleme Atlası (1990–2026)"
            summary="Kamu maliyesi, belediye ve bakanlık denetimleri, kayıt dışı para trafiği ve iyileşme yol haritası."
            publishDate="2026-11-27"
            route="/ozel-otopsi"
            slug="ekonomik-kurumsal-otopsi-1990-2026"
            fullscreenHref="/special/turkiye-ekonomik-kurumsal-otopsi.html"
          />
        </div>

        <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#121417] leading-snug">
          Türkiye&apos;nin Ekonomik, Kurumsal ve Mali İnceleme Atlası
        </h1>
        <p className="text-xs sm:text-sm text-[#4a5568] leading-relaxed">
          Kamu maliyesi, belediye ve bakanlık denetimleri, kayıt dışı para trafiği, serbest yatırım fonları ve kurumsal iyileşme yol haritasının sadeleştirilmiş etkileşimli özel raporu.
        </p>
      </section>

      <div className="bg-white border border-[#e2dfd7] rounded-xl overflow-hidden shadow-sm">
        <SpecialDossierFrame
          src="/special/turkiye-ekonomik-kurumsal-otopsi.html"
          title="Türkiye Ekonomik ve Kurumsal İnceleme Atlası (1990–2026)"
        />
      </div>
    </div>
  );
}
