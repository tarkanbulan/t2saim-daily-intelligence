import type { Metadata } from "next";
import { getInterdictionRadarData } from "@/lib/interdiction";
import InterdictionRadarClient from "@/components/InterdictionRadarClient";
import JsonLd from "@/components/JsonLd";
import {
  buildBreadcrumbJsonLd,
  buildDatasetJsonLd,
  buildPageMetadata,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title:
    "Küresel Yaptırım, Sızıntı & AML Müdahale Radarı | Global Sanctions & FinCEN Radar",
  description:
    "US OFAC, FinCEN, BM Güvenlik Konseyi, DDoSecrets, ICIJ/OCCRP ve kamusal zincir içi kara liste akışlarının etkileşimli dünya haritalı günlük radarı. Daily sanctions, AML, and leaks telemetry.",
  path: "/yaptirim-radari",
  ogCategory: "SANCTIONS & AML RADAR",
  keywords: [
    "OFAC SDN Radar",
    "FinCEN AML",
    "UN Sanctions Monitor",
    "Illicit Finance OSINT",
    "Küresel Yaptırım Radarı",
    "Crypto Sanctions Freeze",
  ],
});

export default function YaptirimRadariPage() {
  const data = getInterdictionRadarData();
  if (!data) {
    return (
      <div className="rounded-xl border border-[#e2dfd7] bg-white p-6 text-sm text-[#64748b]">
        Yaptırım ve sızıntı radarı verisi henüz yüklenmedi.
      </div>
    );
  }
  return (
    <>
      <JsonLd
        data={buildDatasetJsonLd({
          name: "T2SAIM Global Sanctions, Leaks & Interdiction Radar",
          alternateName: "Küresel Yaptırım ve Müdahale Radarı",
          description:
            "Daily tracking of US OFAC SDN designations, FinCEN advisories, UN Security Council sanctions, ICIJ/OCCRP investigations, and public blockchain interdictions.",
          path: "/yaptirim-radari",
          keywords: [
            "OFAC",
            "FinCEN",
            "UN Sanctions",
            "AML",
            "OCCRP",
            "Interdiction",
          ],
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Ana Sayfa", path: "/" },
          { name: "Yaptırım Radarı", path: "/yaptirim-radari" },
        ])}
      />
      <InterdictionRadarClient data={data} />
    </>
  );
}
