import type { Metadata } from "next";
import { getEws23Countries, getEwsLiveOsint, getEwsSr7Hub } from "@/lib/ews";
import { EwsCalendarClient } from "@/components/EwsCalendarClient";
import JsonLd from "@/components/JsonLd";
import {
  buildBreadcrumbJsonLd,
  buildDatasetJsonLd,
  buildPageMetadata,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title:
    "23 Ülke Makro-Adli Erken Uyarı Takvimi (MFRI_23C) | 23-Country EWS Calendar",
  description:
    "Türkiye, ABD, Kanada, Güney Kore, Almanya, İngiltere, Mısır, Polonya ve 23 ülkede sıfır ileriye bakışlı BIS, Dünya Bankası, FRED ve ulusal adli sensör erken uyarı matrisi. Zero-look-ahead 23-country MFRI_23C index.",
  path: "/ews-takvim",
  ogCategory: "23-COUNTRY EWS · MFRI_23C",
  keywords: [
    "MFRI_23C",
    "23 Country Early Warning",
    "Zero Look-Ahead Risk Index",
    "BIS Cross-Border Banking",
    "Net Errors and Omissions",
    "23 Ülke EWS Takvimi",
  ],
});

export default function EwsTakvimPage() {
  const countries = getEws23Countries();
  const osint = getEwsLiveOsint();
  const sr7Hub = getEwsSr7Hub();
  const todayStr = new Date().toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  return (
    <>
      <JsonLd
        data={buildDatasetJsonLd({
          name: "T2SAIM 23-Country Macro-Forensic Risk Index (MFRI_23C)",
          alternateName: "23 Ülke Makro-Adli Erken Uyarı Takvimi",
          description:
            "Point-in-time zero-look-ahead early warning matrix across 23 economies combining FRED stress, BIS locational banking, World Bank Net Errors & Omissions, and national forensic sensors.",
          path: "/ews-takvim",
          keywords: [
            "MFRI_23C",
            "Early Warning System",
            "Macro-Forensic Risk",
            "BIS",
            "World Bank",
          ],
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Ana Sayfa", path: "/" },
          { name: "EWS 23 Ülke Takvimi", path: "/ews-takvim" },
        ])}
      />
      <EwsCalendarClient
        countries={countries}
        todayStr={todayStr}
        osint={osint}
        sr7Hub={sr7Hub}
      />
    </>
  );
}
