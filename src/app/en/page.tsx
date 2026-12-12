import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import { getAllReports } from "@/lib/reports";
import { getPublishedSpecialTopics, getTodayIstanbulIso } from "@/lib/specials";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  SITE_URL,
} from "@/lib/seo";
import {
  Activity,
  Anchor,
  ArrowRight,
  Calendar,
  FileSearch,
  Globe2,
  MessageSquareWarning,
  Radio,
  ShieldAlert,
  Swords,
} from "lucide-react";

export const dynamic = "force-dynamic";

const baseMeta = buildPageMetadata({
  title:
    "T2SAIM Daily Strategic Intelligence · Global OSINT, Maritime AIS & 23-Country EWS",
  description:
    "Non-profit open-source strategic intelligence (OSINT) portal: 28 maritime AIS chokepoints, 8 global conflict theaters, US OFAC/FinCEN sanctions radar, 23-country MFRI_23C macro-forensic early warning, and forensic finance dossiers.",
  path: "/en",
  locale: "en_US",
  enPath: "/en",
  ogCategory: "GLOBAL OSINT · ENGLISH HUB",
});

export const metadata: Metadata = {
  ...baseMeta,
  alternates: {
    canonical: "/en",
    languages: {
      "tr-TR": "/",
      "en-US": "/en",
      "x-default": "/",
    },
  },
};

const EN_RADARS = [
  {
    href: "/bogaz-radari?lang=en",
    title: "Maritime Chokepoints & AIS Radar (28 Straits)",
    desc: "Daily PortWatch & satellite AIS vessel transit anomaly telemetry covering Strait of Hormuz, Bab el-Mandeb, Suez, Turkish Straits, Panama, and Malacca.",
    icon: Anchor,
    tag: "MARITIME OSINT",
  },
  {
    href: "/catisma-haritasi?lang=en",
    title: "Global Conflict & Escalation Map (8 Theaters)",
    desc: "Live hybrid warfare, shipping strike, energy corridor, and kinetic escalation radar across Hormuz, Red Sea, Levant, Black Sea, Caucasus, Sudan, Taiwan, and South Asia.",
    icon: Swords,
    tag: "CONFLICT MAP",
  },
  {
    href: "/yaptirim-radari?lang=en",
    title: "Global Sanctions, Leaks & Interdiction Radar",
    desc: "Daily US OFAC SDN, FinCEN AML advisories, UN Security Council sanctions, ICIJ/OCCRP leaks, and public on-chain asset freeze flows.",
    icon: ShieldAlert,
    tag: "SANCTIONS & AML",
  },
  {
    href: "/ews-takvim?lang=en",
    title: "23-Country Macro-Forensic Early Warning (MFRI_23C)",
    desc: "Zero-look-ahead point-in-time risk matrix tracking BIS cross-border banking, World Bank Net Errors & Omissions, FRED liquidity stress, and national forensic sensors.",
    icon: Globe2,
    tag: "23-COUNTRY EWS",
  },
  {
    href: "/lm4-adli?lang=en",
    title: "LM-4 Multilingual Forensic Media Audit",
    desc: "GDELT & 4-engine local media telemetry scanning Narrative, Distribution, Socioeconomic Impact, and Institutional Shielding across national ecosystems.",
    icon: Radio,
    tag: "MEDIA FORENSICS",
  },
  {
    href: "/radar-akisi?lang=en",
    title: "Live Multi-Layer Corridor Signal Stream",
    desc: "Continuous cross-domain convergence alerts merging dark fleet detections, sanctions designations, stablecoin surges, and AML enforcement actions.",
    icon: Activity,
    tag: "LIVE STREAM",
  },
  {
    href: "/ozel-konular?lang=en",
    title: "Special Forensic Intelligence Dossiers",
    desc: "Deep-dive empirical investigations into Turkey's Tax Amnesties (p=0.0082), Court of Accounts (Sayıştay) audits, shadow banking, and global narco-liquidity routes.",
    icon: FileSearch,
    tag: "SPECIAL DOSSIERS",
  },
  {
    href: "/katki-ve-elestiri?lang=en",
    title: "Public Error Report, Criticism & Research Desk",
    desc: "Submit data corrections, methodological criticism, or new investigative leads via text, voice recording, or visual evidence under full scientific neutrality.",
    icon: MessageSquareWarning,
    tag: "PUBLIC AUDIT DESK",
  },
];

export default function EnglishHubPage() {
  const today = getTodayIstanbulIso();
  const publishedSpecials = getPublishedSpecialTopics();
  const latestReports = getAllReports().slice(0, 10);

  const specialDir = path.join(process.cwd(), "public", "special");
  const enSpecialFiles = fs.existsSync(specialDir)
    ? fs
        .readdirSync(specialDir)
        .filter((f) => f.endsWith("-en.html"))
        .sort()
    : [];

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "T2SAIM Daily Strategic Intelligence — English Hub",
    url: `${SITE_URL}/en`,
    inLanguage: "en-US",
    description:
      "English-language index for T2SAIM open-source strategic intelligence, 28 maritime chokepoints, conflict map, OFAC/FinCEN sanctions, 23-country EWS, and forensic finance dossiers.",
    isPartOf: { "@id": `${SITE_URL}/#website` },
    publisher: { "@id": `${SITE_URL}/#organization` },
  };

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home (TR)", path: "/" },
    { name: "English Edition", path: "/en" },
  ]);

  return (
    <div className="space-y-8">
      <JsonLd data={collectionJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />

      <section className="bg-white border border-[#e2dfd7] rounded-2xl p-6 sm:p-8 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#8b1e3f] font-bold">
            <Globe2 className="w-4 h-4" />
            <span>T2SAIM · ENGLISH EDITION · {today}</span>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1e3a5f] text-xs font-mono font-bold text-[#1e3a5f] hover:bg-[#f3f1eb] transition-colors"
          >
            Türkçe Ana Sayfa (TR) →
          </Link>
        </div>

        <h1 className="font-serif-editorial text-2xl sm:text-4xl font-bold text-[#121417] leading-tight">
          Global Open-Source Strategic Intelligence, Maritime AIS &amp; 23-Country
          Macro-Forensic Early Warning
        </h1>

        <p className="text-sm sm:text-base text-[#4a5568] leading-relaxed">
          Guided by strict <strong>scientific neutrality</strong> and the{" "}
          <strong>Universal Declaration of Human Rights</strong>, this
          non-profit research portal synthesizes daily satellite maritime AIS
          tracks, sanctions &amp; illicit finance interdictions, multilingual
          local-media forensic audits, and zero-look-ahead 23-country risk
          indicators (<code>MFRI_23C</code>).
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="font-serif-editorial text-xl font-bold text-[#1e3a5f] border-b border-[#e2dfd7] pb-2">
          Live Intelligence Radars &amp; Telemetry Hubs
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {EN_RADARS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group bg-white border border-[#e2dfd7] hover:border-[#1e3a5f] rounded-xl p-5 shadow-xs transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#8b1e3f] font-bold">
                    <span className="inline-flex items-center gap-1.5">
                      <Icon className="w-4 h-4" />
                      {item.tag}
                    </span>
                    <ArrowRight className="w-4 h-4 text-[#1e3a5f] group-hover:translate-x-1 transition-transform" />
                  </div>
                  <h3 className="font-serif-editorial text-lg font-bold text-[#121417] group-hover:text-[#1e3a5f]">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4a5568] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {enSpecialFiles.length > 0 && (
        <section className="bg-white border border-[#e2dfd7] rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="font-serif-editorial text-xl font-bold text-[#8b1e3f]">
            Standalone English Interactive Dossiers ({enSpecialFiles.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {enSpecialFiles.map((fn) => (
              <a
                key={fn}
                href={`/special/${fn}`}
                className="p-4 rounded-xl border border-[#e2dfd7] bg-[#faf9f6] hover:border-[#8b1e3f] transition-colors flex flex-col justify-between gap-2"
              >
                <span className="text-[11px] font-mono text-[#8b1e3f] font-bold">
                  FULL HTML · EN-US
                </span>
                <span className="text-sm font-bold text-[#121417] break-words">
                  {fn.replace(/-en\.html$/, "").replace(/-/g, " ").toUpperCase()}
                </span>
                <span className="text-xs font-semibold text-[#1e3a5f]">
                  Open Interactive Dossier →
                </span>
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#e2dfd7] rounded-2xl p-6 shadow-sm space-y-3">
          <h2 className="font-serif-editorial text-lg font-bold text-[#1e3a5f]">
            Published Special Forensic Dossiers ({publishedSpecials.length})
          </h2>
          <div className="divide-y divide-[#efede7]">
            {publishedSpecials.slice(0, 12).map((item) => (
              <div key={item.slug} className="py-2.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    href={`${item.route}?lang=en`}
                    className="text-sm font-semibold text-[#121417] hover:text-[#8b1e3f] block"
                  >
                    {item.title}
                  </Link>
                  <p className="text-xs text-[#64748b] line-clamp-2 mt-0.5">
                    {item.summary}
                  </p>
                </div>
                <span className="text-[11px] font-mono text-[#8b1e3f] shrink-0 inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {item.publishDate}
                </span>
              </div>
            ))}
          </div>
          <Link
            href="/ozel-konular?lang=en"
            className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#8b1e3f] hover:underline pt-1"
          >
            Browse All {publishedSpecials.length} Special Dossiers →
          </Link>
        </div>

        <div className="bg-white border border-[#e2dfd7] rounded-2xl p-6 shadow-sm space-y-3">
          <h2 className="font-serif-editorial text-lg font-bold text-[#1e3a5f]">
            Latest Daily Strategic Briefings ({latestReports.length})
          </h2>
          <div className="divide-y divide-[#efede7]">
            {latestReports.map((r) => (
              <div key={r.slug} className="py-2.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    href={`/rapor/${r.slug}?lang=en`}
                    className="text-sm font-semibold text-[#121417] hover:text-[#1e3a5f] block"
                  >
                    {r.headline || r.title}
                  </Link>
                  <p className="text-xs text-[#64748b] line-clamp-2 mt-0.5">
                    {r.blufPreview}
                  </p>
                </div>
                <span className="text-[11px] font-mono text-[#1e3a5f] shrink-0">
                  {r.date || r.cutoff}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
