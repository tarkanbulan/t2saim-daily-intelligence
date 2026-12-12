import type { Metadata } from "next";
import FeedbackFormClient from "@/components/FeedbackFormClient";
import JsonLd from "@/components/JsonLd";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { ShieldCheck } from "lucide-react";

const PAGE_TITLE =
  "Açık Eleştiri, Hata Bildirimi & Öneri Kutusu | Public Feedback & Audit Desk";
const PAGE_DESC =
  "Bilimsel tarafsızlık ilkesiyle İnsan Hakları Evrensel Beyannamesi'ni şiar edinmiş, kâr amacı gütmeyen T2SAIM metodolojisinin açık hata, eleştiri ve yeni araştırma konusu bildirim kanalı.";

export const metadata: Metadata = buildPageMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESC,
  path: "/katki-ve-elestiri",
  ogCategory: "AÇIK ELEŞTİRİ & İHBAR",
  ogDate: "2026-12-12",
});

export default function KatkiVeElestiriPage() {
  return (
    <div className="space-y-6">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Ana Sayfa", path: "/" },
          { name: "Katkı ve Eleştiri", path: "/katki-ve-elestiri" },
        ])}
      />
      <section className="bg-white border border-[#e2dfd7] rounded-2xl p-5 sm:p-8 shadow-sm space-y-3">
        <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#8b1e3f]">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>BİLİMSEL ÖZ-DENETİM · AÇIK KATKI &amp; ELEŞTİRİ MASASI</span>
        </div>
        <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#121417] leading-snug">
          Gördüğünüz Tüm Hataları, En Ağır Eleştirilerinizi ve Yeni Araştırma
          Konularını İletin
        </h1>
        <p className="text-sm text-[#4a5568] leading-relaxed">
          Bu platform, bilimsel tarafsızlık ilkesiyle{" "}
          <strong>İnsan Hakları Evrensel Beyannamesi</strong>&apos;ni temel
          alan kâr amacı gütmeyen T2SAIM metodolojisinin kamuya açık raporlama
          hattıdır. Amacımız bizden ve toplumdan gizleneni bulmaktır: yanlış
          sayı, kırık kaynak, metodolojik eleştiri veya araştırılmasını
          istediğiniz bir konuyu yazılı, sesli ya da görsel olarak buradan
          iletebilirsiniz. Alınma, gücenme olmaz.
        </p>
      </section>

      <FeedbackFormClient />
    </div>
  );
}
