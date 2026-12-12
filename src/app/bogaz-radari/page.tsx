import type { Metadata } from "next";
import { getChokepointRadarData } from "@/lib/chokepoints";
import ChokepointRadarClient from "@/components/ChokepointRadarClient";
import JsonLd from "@/components/JsonLd";
import {
  buildBreadcrumbJsonLd,
  buildDatasetJsonLd,
  buildPageMetadata,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title:
    "Küresel Deniz Darboğazları & AIS Kriz Radarı | Global Maritime Chokepoints Radar",
  description:
    "Hürmüz, Bab el-Mendeb, Süveyş, Türk Boğazları, Panama ve Malakka dahil 28 stratejik deniz darboğazının günlük uydu AIS geçiş anomalileri. Daily satellite AIS monitoring across 28 maritime chokepoints.",
  path: "/bogaz-radari",
  ogCategory: "MARITIME AIS RADAR",
  keywords: [
    "Hürmüz Boğazı AIS",
    "Strait of Hormuz Traffic",
    "Maritime Chokepoints",
    "PortWatch IMF",
    "Red Sea Bab el-Mandeb AIS",
    "Türk Boğazları Gemi Trafiği",
  ],
});

export default function BogazRadariPage() {
  const data = getChokepointRadarData();
  if (!data) {
    return (
      <div className="rounded-xl border border-[#e2dfd7] bg-white p-6 text-sm text-[#64748b]">
        Deniz darboğazları radarı verisi henüz yüklenmedi.
      </div>
    );
  }
  return (
    <>
      <JsonLd
        data={buildDatasetJsonLd({
          name: "T2SAIM 28 Maritime Chokepoints & AIS Anomaly Dataset",
          alternateName: "Küresel 28 Deniz Darboğazı Uydu AIS Radarı",
          description:
            "Daily vessel transit anomalies and energy/FX shock telemetry across 28 global maritime chokepoints including Strait of Hormuz, Bab el-Mandeb, Suez, and Turkish Straits.",
          path: "/bogaz-radari",
          keywords: [
            "Maritime AIS",
            "Strait of Hormuz",
            "Bab el-Mandeb",
            "Chokepoints",
            "PortWatch",
          ],
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Ana Sayfa", path: "/" },
          { name: "Boğaz Radarı", path: "/bogaz-radari" },
        ])}
      />
      <ChokepointRadarClient data={data} />
    </>
  );
}
