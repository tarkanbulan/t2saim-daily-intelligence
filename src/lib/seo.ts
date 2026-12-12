import type { Metadata } from "next";
import { buildOgImageUrl } from "./og";

export const SITE_URL = "https://t2saim-daily-intelligence.vercel.app";
export const SITE_NAME_TR = "T2SAIM Günlük Stratejik İstihbarat";
export const SITE_NAME_EN = "T2SAIM Daily Strategic Intelligence";

export const DEFAULT_KEYWORDS: string[] = [
  "T2SAIM",
  "Günlük Stratejik İstihbarat",
  "Daily Strategic Intelligence",
  "OSINT",
  "Open Source Intelligence",
  "Açık Kaynak İstihbarat",
  "EWS 23 Ülke",
  "23-Country Early Warning System",
  "MFRI_23C",
  "Makro Adli Risk Endeksi",
  "Macro-Forensic Risk Index",
  "Strait of Hormuz AIS",
  "Hürmüz Boğazı Deniz Trafiği",
  "Maritime Chokepoints Radar",
  "OFAC Sanctions Radar",
  "FinCEN AML Radar",
  "Türkiye Ekonomi Otopsi",
  "Sayıştay Denetim Analizi",
  "Varlık Barışı Net Hata Noksan",
  "Illicit Financial Flows",
  "Anti-Money Laundering OSINT",
  "LM-4 Forensic Media Audit",
  "Veritas Per Se",
];

export interface BuildPageMetadataOpts {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  ogCategory?: string;
  ogDate?: string;
  ogTitle?: string;
  ogSummary?: string;
  type?: "website" | "article";
  publishedTime?: string;
  locale?: "tr_TR" | "en_US";
  enPath?: string;
  noIndex?: boolean;
}

export function buildPageMetadata(opts: BuildPageMetadataOpts): Metadata {
  const cleanPath = opts.path.startsWith("/") ? opts.path : `/${opts.path}`;
  const isEn = opts.locale === "en_US";
  const enTarget = opts.enPath ?? `${cleanPath}${cleanPath.includes("?") ? "&" : "?"}lang=en`;
  const trTarget = isEn && cleanPath === "/en" ? "/" : cleanPath;

  const ogImg = buildOgImageUrl({
    title: opts.ogTitle || opts.title,
    summary: opts.ogSummary || opts.description,
    date: opts.ogDate || opts.publishedTime,
    category: opts.ogCategory || (isEn ? "T2SAIM OSINT" : "T2SAIM İSTİHBARAT"),
  });

  const openGraph: Metadata["openGraph"] =
    opts.type === "article"
      ? {
          type: "article",
          url: `${SITE_URL}${cleanPath}`,
          siteName: isEn ? SITE_NAME_EN : SITE_NAME_TR,
          locale: isEn ? "en_US" : "tr_TR",
          alternateLocale: isEn ? ["tr_TR"] : ["en_US"],
          title: opts.title,
          description: opts.description,
          publishedTime: opts.publishedTime,
          authors: ["T2SAIM OSINT Council"],
          images: [{ url: ogImg, width: 1200, height: 630, alt: opts.title }],
        }
      : {
          type: "website",
          url: `${SITE_URL}${cleanPath}`,
          siteName: isEn ? SITE_NAME_EN : SITE_NAME_TR,
          locale: isEn ? "en_US" : "tr_TR",
          alternateLocale: isEn ? ["tr_TR"] : ["en_US"],
          title: opts.title,
          description: opts.description,
          images: [{ url: ogImg, width: 1200, height: 630, alt: opts.title }],
        };

  return {
    title: opts.title,
    description: opts.description,
    keywords: opts.keywords
      ? Array.from(new Set([...opts.keywords, ...DEFAULT_KEYWORDS.slice(0, 10)]))
      : DEFAULT_KEYWORDS,
    alternates: {
      canonical: cleanPath,
      languages: {
        "tr-TR": trTarget,
        "en-US": enTarget,
        "x-default": trTarget,
      },
    },
    robots: opts.noIndex
      ? {
          index: false,
          follow: false,
          noarchive: true,
          nosnippet: true,
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        },
    openGraph,
    twitter: {
      card: "summary_large_image",
      title: opts.title,
      description: opts.description,
      images: [ogImg],
    },
  };
}

export function buildOrganizationAndWebsiteJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ResearchOrganization",
        "@id": `${SITE_URL}/#organization`,
        name: "T2SAIM Open-Source Strategic Intelligence",
        alternateName: [
          "T2SAIM Günlük Stratejik İstihbarat",
          "T2SAIM Daily Strategic Intelligence",
        ],
        url: SITE_URL,
        description:
          "Bilimsel tarafsızlık ilkesiyle İnsan Hakları Evrensel Beyannamesi'ni şiar edinmiş, kâr amacı gütmeyen açık kaynak stratejik istihbarat (OSINT), adli finans ve erken uyarı araştırma platformu. Non-profit open-source intelligence (OSINT) and macro-forensic early warning platform guided by scientific neutrality and the Universal Declaration of Human Rights.",
        foundingPrinciple: "Universal Declaration of Human Rights · Scientific Neutrality",
        areaServed: "Global",
        knowsLanguage: ["tr-TR", "en-US"],
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "Public Editorial & Fact-Check Desk",
          url: `${SITE_URL}/katki-ve-elestiri`,
          availableLanguage: ["Turkish", "English"],
        },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME_TR,
        alternateName: SITE_NAME_EN,
        inLanguage: ["tr-TR", "en-US"],
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
    ],
  };
}

export function buildBreadcrumbJsonLd(
  items: { name: string; path: string }[]
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${SITE_URL}${item.path.startsWith("/") ? item.path : `/${item.path}`}`,
    })),
  };
}

export function buildArticleJsonLd(opts: {
  title: string;
  description: string;
  path: string;
  datePublished: string;
  dateModified?: string;
  imageUrl: string;
  section: string;
  keywords?: string[];
  inLanguage?: "tr-TR" | "en-US";
}): Record<string, unknown> {
  const fullUrl = `${SITE_URL}${opts.path.startsWith("/") ? opts.path : `/${opts.path}`}`;
  const fullImage = opts.imageUrl.startsWith("http")
    ? opts.imageUrl
    : `${SITE_URL}${opts.imageUrl.startsWith("/") ? opts.imageUrl : `/${opts.imageUrl}`}`;

  return {
    "@context": "https://schema.org",
    "@type": "Report",
    headline: opts.title,
    description: opts.description,
    url: fullUrl,
    mainEntityOfPage: { "@type": "WebPage", "@id": fullUrl },
    datePublished: opts.datePublished,
    dateModified: opts.dateModified || opts.datePublished,
    inLanguage: opts.inLanguage || "tr-TR",
    articleSection: opts.section,
    keywords: (opts.keywords || DEFAULT_KEYWORDS.slice(0, 8)).join(", "),
    image: [fullImage],
    author: { "@id": `${SITE_URL}/#organization` },
    publisher: { "@id": `${SITE_URL}/#organization` },
    isAccessibleForFree: true,
  };
}

export function buildDatasetJsonLd(opts: {
  name: string;
  alternateName?: string;
  description: string;
  path: string;
  keywords: string[];
  inLanguage?: string[];
}): Record<string, unknown> {
  const fullUrl = `${SITE_URL}${opts.path.startsWith("/") ? opts.path : `/${opts.path}`}`;
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: opts.name,
    alternateName: opts.alternateName,
    description: opts.description,
    url: fullUrl,
    inLanguage: opts.inLanguage || ["tr-TR", "en-US"],
    keywords: opts.keywords,
    creator: { "@id": `${SITE_URL}/#organization` },
    publisher: { "@id": `${SITE_URL}/#organization` },
    isAccessibleForFree: true,
    license: "https://creativecommons.org/licenses/by-nc/4.0/",
  };
}
