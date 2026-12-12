import type { Metadata } from "next";
import { Scale } from "lucide-react";
import SpecialWhatsappShareBar from "@/components/SpecialWhatsappShareBar";
import SpecialDossierFrame from "@/components/SpecialDossierFrame";
import JsonLd from "@/components/JsonLd";
import { buildOgImageUrl } from "@/lib/og";
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
} from "@/lib/seo";

const TITLE = "Siyasal Kutuplaşma, Kurumsal Güven, NEET ve Finansal Suçlar (2010–2026)";
const DESC =
  "TÜİK, TCMB, Eurostat, OECD ve V-Dem verileriyle Türkiye'de siyasal kutuplaşma, genç atıl işgücü (NEET) ve TCK m.158 bilişim/banka dolandırıcılığı arasındaki nedensellik analizi.";

export const metadata: Metadata = buildPageMetadata({
  title: TITLE,
  description: DESC,
  path: "/ozel-kutuplasma",
  ogCategory: "2010–2026 SENTEZ",
  ogDate: "2026-11-28",
  type: "article",
  publishedTime: "2026-11-28",
});

export default function OzelKutuplasmaPage() {
  const ogImg = buildOgImageUrl({
    title: TITLE,
    summary: DESC,
    date: "2026-11-28",
    category: "2010–2026 SENTEZ",
  });
  return (
    <div className="space-y-4 sm:space-y-6">
      <JsonLd
        data={buildArticleJsonLd({
          title: TITLE,
          description: DESC,
          path: "/ozel-kutuplasma",
          datePublished: "2026-11-28",
          imageUrl: ogImg,
          section: "Siyasal Kutuplaşma & Finansal Suçlar",
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Ana Sayfa", path: "/" },
          { name: "Özel Konular", path: "/ozel-konular" },
          { name: TITLE, path: "/ozel-kutuplasma" },
        ])}
      />
      <section className="bg-white border border-[#e2dfd7] rounded-xl p-4 sm:p-6 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#8b1e3f] font-bold">
            <Scale className="w-4 h-4 shrink-0" />
            <span>ÖZEL KONU · 2010–2026 KARŞILAŞTIRMALI SENTEZ</span>
          </div>

          <SpecialWhatsappShareBar
            title="Siyasal Kutuplaşma, Kurumsal Güven, NEET ve Finansal Suçlar (2010–2026)"
            summary="Siyasal kutuplaşma, genç atıl işgücü (NEET) ve TCK m.158 bilişim/banka dolandırıcılığı arasındaki nedensellik analizi."
            publishDate="2026-11-28"
            route="/ozel-kutuplasma"
            slug="kutuplasma-neet-finansal-suclar"
            fullscreenHref="/special/kutuplasma-neet-finansal-suclar.html"
          />
        </div>

        <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#121417] leading-snug">
          Siyasal Kutuplaşma, Kurumsal Güven, NEET ve Finansal Suçlar
        </h1>
        <p className="text-xs sm:text-sm text-[#4a5568] leading-relaxed">
          TÜİK · ASİGM · TCMB · Eurostat · OECD · V-Dem verileriyle Türkiye&apos;de siyasal kutuplaşma, genç atıl işgücü (NEET) ve TCK m.158 bilişim/banka dolandırıcılığı arasındaki nedensellik analizi.
        </p>
      </section>

      <div className="bg-white border border-[#e2dfd7] rounded-xl overflow-hidden shadow-sm">
        <SpecialDossierFrame
          src="/special/kutuplasma-neet-finansal-suclar.html"
          title="Siyasal Kutuplaşma, NEET ve Finansal Suçlar (2010–2026)"
        />
      </div>
    </div>
  );
}
