import { Scale } from "lucide-react";
import SpecialWhatsappShareBar from "@/components/SpecialWhatsappShareBar";
import SpecialDossierFrame from "@/components/SpecialDossierFrame";

export default function SpecialEditionPage() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <section className="bg-white border border-[#e2dfd7] rounded-xl p-4 sm:p-6 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#8b1e3f] font-bold">
            <Scale className="w-4 h-4 shrink-0" />
            <span>SPECIAL EDITION · ADLİ FİNANS DOSYASI (2012–2026)</span>
          </div>

          <SpecialWhatsappShareBar
            title="Türkiye Adli Finans Mekanizmaları İncelemesi (2012–2026)"
            summary="Serbest Fonlar, SPK 2026/61 Tasfiyeleri, E-Para Lisans Zinciri ve Kapalıçarşı yapısal karşılaştırması."
            publishDate="2026-11-26"
            route="/special-edition"
            slug="adli-finans-2012-2026"
            fullscreenHref="/special/turkiye-adli-finans-2012-2026.html"
          />
        </div>

        <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#121417] leading-snug">
          Türkiye Adli Finans Mekanizmaları İncelemesi
        </h1>
        <p className="text-xs sm:text-sm text-[#4a5568] leading-relaxed">
          Serbest Fonlar, SPK 2026/61 Tasfiyeleri, E-Para Lisans Zinciri, Kapalıçarşı ve 2012–2016 Zarrab/Halkbank Yapısal Karşılaştırması (Etkileşimli Chart.js &amp; 47 Kayıtlı Veri Gezgini).
        </p>
      </section>

      <div className="bg-white border border-[#e2dfd7] rounded-xl overflow-hidden shadow-sm">
        <SpecialDossierFrame
          src="/special/turkiye-adli-finans-2012-2026.html"
          title="Türkiye Adli Finans Mekanizmaları İncelemesi (2012–2026)"
        />
      </div>
    </div>
  );
}
