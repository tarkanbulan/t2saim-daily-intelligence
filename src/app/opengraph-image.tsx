import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Günlük Stratejik İstihbarat & Küresel Kriz Radarı";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #0b1220 0%, #1e3a5f 60%, #4c1124 100%)",
          color: "#f8fafc",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div
            style={{
              fontSize: 20,
              letterSpacing: 4,
              color: "#fda4af",
              fontWeight: 700,
              textTransform: "uppercase",
            }}
          >
            OSINT · STRATEJİK ÖNGÖRÜ · CANLI RADAR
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
            HER GÜN 08:45 TSİ GÜNCEL
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.08 }}>
            Günlük Stratejik İstihbarat
          </div>
          <div style={{ fontSize: 28, color: "#cbd5e1", lineHeight: 1.35, maxWidth: 960 }}>
            28 Deniz Boğazı Uydu AIS · 8 Cephe Çatışma Haritası · OFAC/FinCEN/Türkiye Hukuk &amp; Tahkim · 23 Ülke EWS Takvimi
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.2)",
            paddingTop: 24,
            fontSize: 22,
            color: "#94a3b8",
          }}
        >
          <span>t2saim-daily-intelligence.vercel.app</span>
          <span style={{ color: "#fda4af", fontWeight: 700 }}>VERITAS PER SE</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
