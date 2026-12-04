import type { Metadata } from "next";
import { getInterdictionRadarData } from "@/lib/interdiction";
import InterdictionRadarClient from "@/components/InterdictionRadarClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Küresel Yaptırım, Sızıntı & Müdahale Radarı (Vektör A/B/C)",
  description:
    "US OFAC, FinCEN, BM Güvenlik Konseyi, DDoSecrets, ICIJ/OCCRP ve kamusal zincir içi kara liste akışlarının etkileşimli dünya haritalı günlük radarı.",
};

export default function YaptirimRadariPage() {
  const data = getInterdictionRadarData();
  if (!data) {
    return (
      <div className="rounded-xl border border-[#e2dfd7] bg-white p-6 text-sm text-[#64748b]">
        Yaptırım ve sızıntı radarı verisi henüz yüklenmedi.
      </div>
    );
  }
  return <InterdictionRadarClient data={data} />;
}
