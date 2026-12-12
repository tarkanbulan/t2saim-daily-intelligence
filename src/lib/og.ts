export function buildOgImageUrl({
  title,
  summary,
  date,
  category,
}: {
  title: string;
  summary?: string;
  date?: string;
  category?: string;
}): string {
  const params = new URLSearchParams();
  params.set("title", (title || "T2SAIM İstihbarat Raporu").slice(0, 140));
  if (summary) {
    params.set("summary", summary.slice(0, 220));
  }
  if (date) {
    params.set("date", date.slice(0, 40));
  }
  if (category) {
    params.set("cat", category.slice(0, 40));
  }
  return `/api/og?${params.toString()}`;
}
