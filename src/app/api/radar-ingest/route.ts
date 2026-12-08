import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const LEAK_RE =
  /(T2SAIM|Silvana|LM-[1-4]|DOLGAP|BUNCH|SPOCK|HERMES|SENTINELA|RUFLO|MCMC|Daubert|HardVeto|EFMI|Soddy|\bZTJ\b|\bIUY\b|\bSST\b|ACH\+\+|ACH\+|Kara Madde|V57|B-\d{2}|TSA-\d+|08_IntelAIM|BlueFront|Analitik Kesişimi)/gi;

function scrubPublic(text: string): string {
  return text
    .replace(LEAK_RE, "")
    .replace(/\(\s*[/,&\-\s]*\)/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export async function POST(req: NextRequest) {
  const expectedSecret = (process.env.RADAR_INGEST_SECRET || "").trim();
  const providedSecret = (req.headers.get("x-radar-secret") || "").trim();

  if (!expectedSecret || providedSecret !== expectedSecret) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const rawText = typeof body?.text === "string" ? body.text.trim() : "";
  const rawTitle = typeof body?.title === "string" ? body.title.trim() : "Canlı Radar Sinyali";
  const links: string[] = Array.isArray(body?.links)
    ? body.links.filter((u: unknown) => typeof u === "string" && u.startsWith("http")).slice(0, 8)
    : [];

  if (!rawText) {
    return NextResponse.json({ ok: false, error: "empty_text" }, { status: 400 });
  }

  const rawCategory = typeof body?.category === "string" && body.category.trim() ? body.category.trim() : "Canlı Sinyal Akışı";

  // GitHub Trend raporlari yalnizca ozeldir (Telegram + yerel arsiv), kamuya acik siteye yazilmaz
  if (/github|yıldız\s*kazanan/i.test(rawCategory) || /günlük\s*github\s*trend/i.test(rawTitle)) {
    return NextResponse.json({ ok: true, persisted: false, skipped: "private_only_github" });
  }

  const cleanItem = {
    id: typeof body?.id === "string" && body.id ? body.id : "sig_" + Date.now(),
    publishedAt: typeof body?.capturedAt === "string" ? body.capturedAt : new Date().toISOString(),
    category: scrubPublic(rawCategory).slice(0, 80) || "Canlı Sinyal Akışı",
    title: scrubPublic(rawTitle).slice(0, 140),
    summary: scrubPublic(rawText).slice(0, 1600),
    sources: links,
  };

  // Optional GitHub persistence (zero-cost permanent store -> auto-triggers Vercel rebuild)
  const ghToken = (process.env.GITHUB_RADAR_TOKEN || "").trim();
  const ghRepo = (process.env.GITHUB_RADAR_REPO || "tarkanbulan/t2saim-daily-intelligence").trim();
  const ghPath = "content/radar-feed/feed.json";

  if (!ghToken) {
    return NextResponse.json({
      ok: true,
      persisted: false,
      note: "Sanitized OK; set GITHUB_RADAR_TOKEN on Vercel for automatic permanent feed commits.",
      item: cleanItem,
    });
  }

  try {
    const apiBase = `https://api.github.com/repos/${ghRepo}/contents/${ghPath}`;
    const headers = {
      Authorization: `Bearer ${ghToken}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "radar-ingest-relay",
      "Content-Type": "application/json",
    };

    const getRes = await fetch(apiBase, { headers });
    let sha: string | undefined;
    let feed: { updatedAt: string; items: typeof cleanItem[] } = { updatedAt: "", items: [] };

    if (getRes.ok) {
      const getJson = await getRes.json();
      sha = getJson.sha;
      const decoded = Buffer.from(getJson.content || "", "base64").toString("utf-8");
      feed = JSON.parse(decoded);
    }

    if (feed.items.some((x) => x.id === cleanItem.id)) {
      return NextResponse.json({ ok: true, persisted: true, duplicate: true, id: cleanItem.id });
    }

    feed.items = [cleanItem, ...feed.items].slice(0, 50);
    feed.updatedAt = new Date().toISOString();

    const putRes = await fetch(apiBase, {
      method: "PUT",
      headers,
      body: JSON.stringify({
        message: `chore(radar): ingest live signal ${cleanItem.id}`,
        content: Buffer.from(JSON.stringify(feed, null, 2) + "\n", "utf-8").toString("base64"),
        sha,
      }),
    });

    if (!putRes.ok) {
      return NextResponse.json({ ok: false, error: `github_${putRes.status}` }, { status: 502 });
    }

    return NextResponse.json({ ok: true, persisted: true, id: cleanItem.id });
  } catch {
    return NextResponse.json({ ok: false, error: "persist_failed" }, { status: 500 });
  }
}
