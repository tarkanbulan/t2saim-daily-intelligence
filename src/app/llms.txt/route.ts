import fs from "node:fs";
import path from "node:path";
import { getAllReports } from "@/lib/reports";
import { getPublishedSpecialTopics, getTodayIstanbulIso } from "@/lib/specials";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function GET() {
  const today = getTodayIstanbulIso();
  const specials = getPublishedSpecialTopics();
  const reports = getAllReports().slice(0, 15);

  const specialDir = path.join(process.cwd(), "public", "special");
  const enHtmlFiles = fs.existsSync(specialDir)
    ? fs
        .readdirSync(specialDir)
        .filter((f) => f.endsWith("-en.html"))
        .sort()
    : [];

  const lines: string[] = [
    "# T2SAIM · Günlük Stratejik İstihbarat | Daily Strategic Intelligence",
    "",
    "> Non-profit, scientifically neutral open-source intelligence (OSINT), forensic finance, maritime AIS chokepoint monitoring, and 23-country macroeconomic early warning portal guided by the Universal Declaration of Human Rights (Veritas Per Se).",
    "> Bilimsel tarafsızlık ilkesiyle İnsan Hakları Evrensel Beyannamesi'ni şiar edinmiş kâr amacı gütmeyen açık kaynak stratejik istihbarat, adli finans ve 23 ülke erken uyarı platformu.",
    "",
    `- Updated (Istanbul UTC+3): ${today}`,
    `- Primary Turkish Portal: ${SITE_URL}/`,
    `- English Hub: ${SITE_URL}/en`,
    `- XML Sitemap: ${SITE_URL}/sitemap.xml`,
    `- Public Error Report & Criticism Desk: ${SITE_URL}/katki-ve-elestiri`,
    "",
    "## Live Radars & Telemetry Datasets (Turkish & `?lang=en` English)",
    `- [Maritime Chokepoints Radar (28 Straits / AIS Anomalies)](${SITE_URL}/bogaz-radari?lang=en): Daily satellite AIS & PortWatch cargo disruption monitoring including Strait of Hormuz, Bab el-Mandeb, Suez, Turkish Straits, Malacca, Panama.`,
    `- [Global Conflict & Escalation Map (8 Theaters)](${SITE_URL}/catisma-haritasi?lang=en): Multi-theater OSINT military, hybrid, and energy escalation dashboard.`,
    `- [Global Sanctions, Leaks & Interdiction Radar](${SITE_URL}/yaptirim-radari?lang=en): US OFAC, FinCEN, UN Security Council, ICIJ/OCCRP, and public on-chain sanctions telemetry.`,
    `- [23-Country Macro-Forensic Early Warning Calendar (MFRI_23C)](${SITE_URL}/ews-takvim?lang=en): Zero-look-ahead macro-forensic risk index tracking 23 countries across BIS, World Bank, FRED, and national forensic sensors.`,
    `- [LM-4 Forensic Local Media Audit](${SITE_URL}/lm4-adli?lang=en): GDELT + 4-engine multilingual framing & disinformation telemetry.`,
    `- [Live Multi-Layer Signal Stream](${SITE_URL}/radar-akisi?lang=en): Real-time open-source corridor convergence alerts.`,
    "",
    "## Standalone English HTML Dossiers",
    ...(enHtmlFiles.length > 0
      ? enHtmlFiles.map((fn) => `- [${fn}](${SITE_URL}/special/${fn})`)
      : ["- No standalone EN HTML files indexed."]),
    "",
    `## Published Special Intelligence Dossiers (${specials.length})`,
    ...specials.map(
      (s) =>
        `- [${s.title} (${s.publishDate})](${SITE_URL}${s.route}): ${s.summary}`
    ),
    "",
    `## Recent Daily Strategic Briefings (${reports.length} latest)`,
    ...reports.map(
      (r) =>
        `- [${r.headline || r.title} (${r.date || r.cutoff})](${SITE_URL}/rapor/${r.slug}): ${r.blufPreview}`
    ),
    "",
  ];

  return new Response(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
