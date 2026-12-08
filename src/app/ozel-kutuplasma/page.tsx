import { ArrowLeft, ExternalLink, Scale } from "lucide-react";
import Link from "next/link";
import SpecialWhatsappShareBar from "@/components/SpecialWhatsappShareBar";

export default function OzelKutuplasmaPage() {
  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#e2dfd7] rounded-xl p-5 sm:p-7 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#8b1e3f] font-bold mb-1.5">
            <Scale className="w-4 h-4" />
            <span>ÖZEL KONU · 2010–2026 KARŞILAŞTIRMALI SENTEZ</span>
          </div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#121417]">
            Siyasal Kutuplaşma, Kurumsal Güven, NEET ve Finansal Suçlar
          </h1>
          <p className="text-xs sm:text-sm text-[#4a5568] mt-1">
            TÜİK · ASİGM · TCMB · Eurostat · OECD · V-Dem verileriyle Türkiye&apos;de siyasal kutuplaşma, genç atıl işgücü (NEET) ve TCK m.158 bilişim/banka dolandırıcılığı arasındaki nedensellik analizi.
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-2.5 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#e2dfd7] bg-[#faf9f6] text-xs font-mono font-semibold text-[#1e3a5f] hover:bg-[#efede7]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Günlük Brifing
            </Link>
            <a
              href="/special/kutuplasma-neet-finansal-suclar.html"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1e3a5f] text-white text-xs font-mono font-semibold hover:bg-[#162c48]"
            >
              Tam Ekran Aç
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
          <SpecialWhatsappShareBar
            title="Siyasal Kutuplaşma, Kurumsal Güven, NEET ve Finansal Suçlar (2010–2026)"
            summary="Siyasal kutuplaşma, genç atıl işgücü (NEET) ve TCK m.158 bilişim/banka dolandırıcılığı arasındaki nedensellik analizi."
            publishDate="2026-11-28"
            route="/ozel-kutuplasma"
            slug="kutuplasma-neet-finansal-suclar"
          />
        </div>
      </section>

      <div className="bg-white border border-[#e2dfd7] rounded-xl overflow-hidden shadow-sm">
        <iframe
          src="/special/kutuplasma-neet-finansal-suclar.html"
          title="Siyasal Kutuplaşma, NEET ve Finansal Suçlar (2010–2026)"
          className="w-full h-[82vh] min-h-[680px] border-0"
        />
      </div>
    </div>
  );
}
