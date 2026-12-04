import type { Metadata } from "next";
import { getConflictRadarData } from "@/lib/conflicts";
import ConflictMapClient from "@/components/ConflictMapClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Küresel Çatışma, Gerilim & Savaş Haritası",
  description:
    "Hürmüz, Kızıldeniz, Levant, Karadeniz, Türkiye Sınır/Kafkasya, Sudan, Tayvan ve Güney Asya cephelerinden günlük çatışma ve askeri gerilim haritası.",
};

export default function CatismaHaritasiPage() {
  const data = getConflictRadarData();
  if (!data) {
    return (
      <div className="rounded-xl border border-[#e2dfd7] bg-white p-6 text-sm text-[#64748b]">
        Çatışma haritası verisi henüz yüklenmedi.
      </div>
    );
  }
  return <ConflictMapClient data={data} />;
}
