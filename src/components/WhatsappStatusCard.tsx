"use client";

import React, { useState } from "react";

interface Props {
  dateLabel: string;
  hormuzPct: number | null;
  criticalChokepoints: number;
  brentPrice: number | null;
  usdTry: number | null;
  activeConflicts: number;
  escalationCount: number;
  interdictionCount: number;
  ewsSignals: number;
}

export default function WhatsappStatusCard({
  dateLabel,
  hormuzPct,
  criticalChokepoints,
  brentPrice,
  usdTry,
  activeConflicts,
  escalationCount,
  interdictionCount,
  ewsSignals,
}: Props) {
  const [copied, setCopied] = useState(false);

  const shareText = [
    `📡 ${dateLabel} — Günlük Stratejik İstihbarat Yayında`,
    hormuzPct !== null
      ? `🌊 Hürmüz Boğazı (Uydu AIS): ${hormuzPct > 0 ? "+" : ""}${hormuzPct}% (${criticalChokepoints} kritik boğaz)`
      : `🌊 Küresel Boğaz Radarı: ${criticalChokepoints} kritik darboğaz`,
    brentPrice !== null || usdTry !== null
      ? `⚡ ${brentPrice !== null ? `Brent: $${brentPrice}` : ""}${
          brentPrice !== null && usdTry !== null ? " · " : ""
        }${usdTry !== null ? `TCMB USD/TRY: ${usdTry.toFixed(2)} ₺` : ""}`
      : null,
    `🔥 Çatışma Haritası: ${activeConflicts} Aktif · ${escalationCount} Gerilim`,
    `⚖️ Yaptırım & Türkiye Hukuk/Tahkim: ${interdictionCount} kayıt · 23 Ülke OSINT: ${ewsSignals}`,
    `👇 Canlı haritalar ve günlük brifing:`,
    `https://t2saim-daily-intelligence.vercel.app`,
  ]
    .filter(Boolean)
    .join("\n");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* fallback ignored */
    }
  };

  const handleDownload9x16 = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
    grad.addColorStop(0, "#0b1220");
    grad.addColorStop(0.55, "#1e3a5f");
    grad.addColorStop(1, "#4c1124");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1920);

    // Top badge
    ctx.fillStyle = "#fda4af";
    ctx.font = "bold 30px monospace";
    ctx.fillText("OSINT · STRATEJİK İSTİHBARAT RADARI", 80, 140);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 76px Georgia, serif";
    ctx.fillText("Günlük Komuta", 80, 245);
    ctx.fillText("Özeti", 80, 330);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 32px monospace";
    ctx.fillText(dateLabel + " · CANLI VERİ", 80, 400);

    // Metric boxes
    const cards = [
      {
        label: "BOĞAZ KRİZ RADARI (BM/IMF AIS)",
        val:
          hormuzPct !== null
            ? `Hürmüz ${hormuzPct > 0 ? "+" : ""}${hormuzPct}%`
            : `${criticalChokepoints} Kritik Boğaz`,
        sub: `${criticalChokepoints} kritik darboğaz · 28 boğaz canlı`,
        accent: "#38bdf8",
      },
      {
        label: "ENERJİ & TCMB RESMİ KUR",
        val:
          brentPrice !== null
            ? `Brent $${brentPrice}`
            : usdTry !== null
            ? `USD ${usdTry.toFixed(2)} ₺`
            : "Canlı Piyasa Bandı",
        sub: usdTry !== null ? `TCMB Resmi USD/TRY: ${usdTry.toFixed(4)} ₺` : "Günlük güncelleme",
        accent: "#fbbf24",
      },
      {
        label: "KÜRESEL ÇATIŞMA & SAVAŞ HARİTASI",
        val: `${activeConflicts} Aktif · ${escalationCount} Gerilim`,
        sub: "8 stratejik cephe · son 7 gün doğrulanmış",
        accent: "#f87171",
      },
      {
        label: "YAPTIRIM, TÜRKİYE HUKUK & 23 ÜLKE EWS",
        val: `${interdictionCount} Kayıt · ${ewsSignals} Sinyal`,
        sub: "OFAC · FinCEN · Tahkim · Halkbank · 138 Kurum",
        accent: "#34d399",
      },
    ];

    let y = 470;
    for (const c of cards) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(75, y, 930, 255, 24);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = c.accent;
      ctx.fillRect(75, y + 28, 10, 199);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold 24px monospace";
      ctx.fillText(c.label, 120, y + 68);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 56px sans-serif";
      ctx.fillText(c.val, 120, y + 148);

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "28px sans-serif";
      ctx.fillText(c.sub, 120, y + 210);

      y += 290;
    }

    // Footer CTA
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.beginPath();
    ctx.roundRect(75, 1665, 930, 145, 22);
    ctx.fill();

    ctx.fillStyle = "#fda4af";
    ctx.font = "bold 26px monospace";
    ctx.fillText("ÜCRETSİZ · REKLAMSIZ · HER SABAH 08:45 TSİ", 115, 1720);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 34px monospace";
    ctx.fillText("t2saim-daily-intelligence.vercel.app", 115, 1776);

    const link = document.createElement("a");
    link.download = `gunluk-istihbarat-whatsapp-durum.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return (
    <div className="rounded-xl border border-[#e2dfd7] bg-[#faf9f6] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="text-xs text-[#374151]">
        <span className="font-mono font-bold text-[#1e3a5f]">
          📱 WHATSAPP DURUM &amp; PAYLAŞIM:
        </span>{" "}
        Günün canlı verileriyle tek tıkla <strong>9:16 dikey durum görseli</strong>{" "}
        indirin veya özet metni kopyalayın.
      </div>
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={handleDownload9x16}
          className="px-3 py-1.5 rounded-lg bg-[#1e3a5f] hover:bg-[#162c48] text-white text-xs font-mono font-semibold transition-colors"
        >
          ⬇️ 9:16 Durum Kartı (PNG)
        </button>
        <button
          type="button"
          onClick={handleCopy}
          className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#f1f5f9] border border-[#cbd5e1] text-[#1e293b] text-xs font-mono font-semibold transition-colors"
        >
          {copied ? "✅ Kopyalandı" : "📋 Metni Kopyala"}
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="px-3 py-1.5 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-mono font-semibold transition-colors"
        >
          WhatsApp&apos;ta Paylaş ↗
        </a>
      </div>
    </div>
  );
}
