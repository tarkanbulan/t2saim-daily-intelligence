import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

export const runtime = "edge";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const title = (
    sp.get("title") || "T2SAIM Günlük Stratejik İstihbarat Raporu"
  )
    .trim()
    .slice(0, 140);
  const summary = (
    sp.get("summary") ||
    "Bilimsel tarafsızlık ilkesiyle açık kaynak doğrulamalı stratejik istihbarat ve adli finans analizi."
  )
    .trim()
    .slice(0, 220);
  const date = (sp.get("date") || "2026-12-12").trim().slice(0, 40);
  const cat = (sp.get("cat") || "ÖZEL DOSYA").trim().slice(0, 40);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background:
            "linear-gradient(135deg, #0b1220 0%, #162944 58%, #4c1124 100%)",
          color: "#f8fafc",
          padding: "52px 60px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              fontSize: 20,
              letterSpacing: 3,
              color: "#fbbf24",
              fontWeight: 800,
              textTransform: "uppercase",
            }}
          >
            {cat}
          </div>
          <div
            style={{
              fontSize: 18,
              background: "rgba(255,255,255,0.12)",
              padding: "8px 18px",
              borderRadius: 999,
              color: "#e2e8f0",
            }}
          >
            {date}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          <div
            style={{
              fontSize: title.length > 78 ? 44 : 52,
              fontWeight: 800,
              lineHeight: 1.14,
              color: "#ffffff",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: 24,
              color: "#cbd5e1",
              lineHeight: 1.4,
            }}
          >
            {summary}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.22)",
            paddingTop: 22,
            fontSize: 20,
            color: "#94a3b8",
          }}
        >
          <span>t2saim-daily-intelligence.vercel.app</span>
          <span style={{ color: "#fda4af", fontWeight: 700 }}>
            T2SAIM · VERITAS PER SE
          </span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
