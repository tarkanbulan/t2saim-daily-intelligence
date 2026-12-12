import fs from "node:fs";
import path from "node:path";
import type { MetadataRoute } from "next";
import { getAllReports } from "@/lib/reports";
import { getPublishedSpecialTopics } from "@/lib/specials";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
      alternates: {
        languages: {
          "tr-TR": `${SITE_URL}/`,
          "en-US": `${SITE_URL}/en`,
        },
      },
    },
    {
      url: `${SITE_URL}/en`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.95,
      alternates: {
        languages: {
          "tr-TR": `${SITE_URL}/`,
          "en-US": `${SITE_URL}/en`,
        },
      },
    },
  ];

  const staticHubs: Array<{
    path: string;
    freq: "hourly" | "daily" | "weekly" | "monthly";
    priority: number;
  }> = [
    { path: "/ozel-konular", freq: "daily", priority: 0.9 },
    { path: "/bogaz-radari", freq: "daily", priority: 0.9 },
    { path: "/catisma-haritasi", freq: "daily", priority: 0.9 },
    { path: "/yaptirim-radari", freq: "daily", priority: 0.9 },
    { path: "/ews-takvim", freq: "daily", priority: 0.9 },
    { path: "/lm4-adli", freq: "daily", priority: 0.85 },
    { path: "/radar-akisi", freq: "hourly", priority: 0.9 },
    { path: "/special-edition", freq: "weekly", priority: 0.85 },
    { path: "/ozel-otopsi", freq: "weekly", priority: 0.85 },
    { path: "/ozel-kutuplasma", freq: "weekly", priority: 0.85 },
    { path: "/katki-ve-elestiri", freq: "monthly", priority: 0.6 },
  ];

  const seenPaths = new Set<string>(["/", "/en"]);
  for (const hub of staticHubs) {
    seenPaths.add(hub.path);
    entries.push({
      url: `${SITE_URL}${hub.path}`,
      lastModified: new Date(),
      changeFrequency: hub.freq,
      priority: hub.priority,
      alternates: {
        languages: {
          "tr-TR": `${SITE_URL}${hub.path}`,
          "en-US": `${SITE_URL}${hub.path}?lang=en`,
        },
      },
    });
  }

  for (const item of getPublishedSpecialTopics()) {
    if (seenPaths.has(item.route)) continue;
    seenPaths.add(item.route);
    entries.push({
      url: `${SITE_URL}${item.route}`,
      lastModified: item.publishDate ? new Date(item.publishDate) : new Date(),
      changeFrequency: "weekly",
      priority: 0.85,
      alternates: {
        languages: {
          "tr-TR": `${SITE_URL}${item.route}`,
          "en-US": `${SITE_URL}${item.route}?lang=en`,
        },
      },
    });
  }

  const specialDir = path.join(process.cwd(), "public", "special");
  if (fs.existsSync(specialDir)) {
    const enFiles = fs
      .readdirSync(specialDir)
      .filter((fn) => fn.endsWith("-en.html"))
      .sort();
    for (const fn of enFiles) {
      const p = `/special/${fn}`;
      if (seenPaths.has(p)) continue;
      seenPaths.add(p);
      entries.push({
        url: `${SITE_URL}${p}`,
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  }

  for (const r of getAllReports()) {
    const p = `/rapor/${r.slug}`;
    if (seenPaths.has(p)) continue;
    seenPaths.add(p);
    entries.push({
      url: `${SITE_URL}${p}`,
      lastModified: r.date ? new Date(r.date) : new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: {
        languages: {
          "tr-TR": `${SITE_URL}${p}`,
          "en-US": `${SITE_URL}${p}?lang=en`,
        },
      },
    });
  }

  return entries;
}
