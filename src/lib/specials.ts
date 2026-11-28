import fs from "node:fs";
import path from "node:path";

export interface SpecialTopicItem {
  publishDate: string;
  slug: string;
  file: string;
  route: string;
  title: string;
  summary: string;
  status: string;
}

export function getTodayIstanbulIso(): string {
  const now = new Date();
  const trTime = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  return trTime.toISOString().slice(0, 10);
}

export function getAllSpecialTopics(): SpecialTopicItem[] {
  const p = path.join(process.cwd(), "content", "special-schedule.json");
  if (!fs.existsSync(p)) return [];
  return JSON.parse(fs.readFileSync(p, "utf-8")) as SpecialTopicItem[];
}

export function getPublishedSpecialTopics(): SpecialTopicItem[] {
  const today = getTodayIstanbulIso();
  return getAllSpecialTopics()
    .filter((item) => item.publishDate <= today)
    .sort((a, b) => b.publishDate.localeCompare(a.publishDate));
}

export function getUpcomingSpecialTopics(): SpecialTopicItem[] {
  const today = getTodayIstanbulIso();
  return getAllSpecialTopics()
    .filter((item) => item.publishDate > today)
    .sort((a, b) => a.publishDate.localeCompare(b.publishDate));
}

export function getSpecialTopicBySlug(slug: string): SpecialTopicItem | undefined {
  return getAllSpecialTopics().find((item) => item.slug === slug);
}
