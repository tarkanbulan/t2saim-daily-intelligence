import type { Metadata } from "next";
import { getChokepointRadarData } from "@/lib/chokepoints";
import ChokepointRadarClient from "@/components/ChokepointRadarClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Küresel Deniz Darboğazları & Kriz Radarı (BM/IMF PortWatch)",
  description:
    "Hürmüz, Bab el-Mendeb, Süveyş, Türk Boğazları, Panama ve Malakka dahil 28 stratejik deniz darboğazının günlük uydu AIS geçiş anomalileri.",
};

export default function BogazRadariPage() {
  const data = getChokepointRadarData();
  if (!data) {
    return (
      <div className="rounded-xl border border-[#e2dfd7] bg-white p-6 text-sm text-[#64748b]">
        Deniz darboğazları radarı verisi henüz yüklenmedi.
      </div>
    );
  }
  return <ChokepointRadarClient data={data} />;
}
