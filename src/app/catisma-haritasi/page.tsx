import type { Metadata } from "next";
import { getConflictRadarData } from "@/lib/conflicts";
import ConflictMapClient from "@/components/ConflictMapClient";
import JsonLd from "@/components/JsonLd";
import {
  buildBreadcrumbJsonLd,
  buildDatasetJsonLd,
  buildPageMetadata,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title:
    "Küresel Çatışma, Gerilim & Savaş Haritası | Global Conflict & Escalation Map",
  description:
    "Hürmüz, Kızıldeniz, Levant, Karadeniz, Türkiye Sınır/Kafkasya, Sudan, Tayvan ve Güney Asya cephelerinden günlük çatışma ve askeri gerilim haritası. Multi-theater OSINT escalation tracking.",
  path: "/catisma-haritasi",
  ogCategory: "CONFLICT OSINT MAP",
  keywords: [
    "Global Conflict Map",
    "Küresel Çatışma Haritası",
    "Strait of Hormuz Escalation",
    "Black Sea OSINT",
    "Red Sea Shipping Strikes",
    "Hybrid Warfare Monitor",
  ],
});

export default function CatismaHaritasiPage() {
  const data = getConflictRadarData();
  if (!data) {
    return (
      <div className="rounded-xl border border-[#e2dfd7] bg-white p-6 text-sm text-[#64748b]">
        Çatışma haritası verisi henüz yüklenmedi.
      </div>
    );
  }
  return (
    <>
      <JsonLd
        data={buildDatasetJsonLd({
          name: "T2SAIM 8-Theater Global Conflict & Escalation Radar",
          alternateName: "Küresel Çatışma ve Gerilim Haritası",
          description:
            "Daily OSINT conflict escalation signals across Strait of Hormuz, Red Sea, Levant, Black Sea, Caucasus, Sudan, Taiwan Strait, and South Asia.",
          path: "/catisma-haritasi",
          keywords: [
            "Conflict Map",
            "OSINT",
            "Hormuz",
            "Red Sea",
            "Black Sea",
            "Taiwan Strait",
          ],
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Ana Sayfa", path: "/" },
          { name: "Çatışma Haritası", path: "/catisma-haritasi" },
        ])}
      />
      <ConflictMapClient data={data} />
    </>
  );
}
