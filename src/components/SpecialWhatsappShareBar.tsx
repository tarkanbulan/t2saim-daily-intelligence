"use client";

import { useState } from "react";
import { Check, Copy, Download, MessageCircle } from "lucide-react";

interface SpecialWhatsappShareBarProps {
  title: string;
  summary: string;
  publishDate: string;
  route: string;
  slug: string;
}

const SITE_ORIGIN = "https://t2saim-daily-intelligence.vercel.app";

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

export default function SpecialWhatsappShareBar({
  title,
  summary,
  publishDate,
  route,
  slug,
}: SpecialWhatsappShareBarProps) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const fullUrl = `${SITE_ORIGIN}${route.startsWith("/") ? route : `/${route}`}`;
  const waText = `📊 ${title}\n\n${summary}\n\n🔗 Etkileşimli Rapor: ${fullUrl}`;
  const waHref = `https://wa.me/?text=${encodeURIComponent(waText)}`;

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(fullUrl);
      } else {
        const ta = document.createElement("textarea");
        ta.value = fullUrl;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: sessiz geç
    }
  };

  const handleDownloadStatusPng = () => {
    setDownloading(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Arka plan: Koyu lacivert editoryal degrade
      const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
      grad.addColorStop(0, "#0b1628");
      grad.addColorStop(0.55, "#152a47");
      grad.addColorStop(1, "#1e3a5f");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1080, 1920);

      // Üst amber vurgu şeridi
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(0, 0, 1080, 18);

      // Rozet
      ctx.fillStyle = "rgba(245, 158, 11, 0.16)";
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(80, 120, 560, 64, 32);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fcd34d";
      ctx.font = "bold 28px monospace";
      ctx.fillText(`ÖZEL ARAŞTIRMA DOSYASI · ${publishDate}`, 114, 162);

      // Ana Başlık
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 66px Georgia, serif";
      const titleLines = wrapCanvasText(ctx, title, 920, 5);
      let y = 300;
      for (const line of titleLines) {
        ctx.fillText(line, 80, y);
        y += 84;
      }

      // Ayırıcı çizgi
      y += 28;
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(80, y, 160, 8);
      y += 72;

      // Özet kutusu (alt bantla asla çakışmayacak dinamik yükseklik)
      const boxHeight = Math.min(540, Math.max(300, 1490 - y));
      const maxSummaryLines = Math.max(4, Math.floor((boxHeight - 96) / 56));
      ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
      ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(80, y, 920, boxHeight, 28);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "38px system-ui, -apple-system, sans-serif";
      const sumLines = wrapCanvasText(ctx, summary, 840, maxSummaryLines);
      let sy = y + 84;
      for (const line of sumLines) {
        ctx.fillText(line, 120, sy);
        sy += 56;
      }

      // Alt bilgi & URL bandı
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.beginPath();
      ctx.roundRect(80, 1540, 920, 220, 24);
      ctx.fill();

      ctx.fillStyle = "#34d399";
      ctx.font = "bold 30px monospace";
      ctx.fillText("ETKİLEŞİMLİ TAM RAPORU OKU", 120, 1615);

      ctx.fillStyle = "#ffffff";
      ctx.font = "28px monospace";
      const urlLines = wrapCanvasText(ctx, fullUrl.replace("https://", ""), 840, 2);
      let uy = 1672;
      for (const ul of urlLines) {
        ctx.fillText(ul, 120, uy);
        uy += 40;
      }

      ctx.fillStyle = "#94a3b8";
      ctx.font = "24px monospace";
      ctx.fillText("Günlük Stratejik İstihbarat · Açık Kaynak İnceleme Platformu", 80, 1845);

      const link = document.createElement("a");
      link.download = `${slug}-wa-durum-9x16.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } finally {
      setTimeout(() => setDownloading(false), 600);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-mono font-semibold transition-colors shadow-xs"
      >
        <MessageCircle className="w-3.5 h-3.5" />
        WhatsApp&apos;ta Paylaş
      </a>

      <button
        type="button"
        onClick={handleDownloadStatusPng}
        disabled={downloading}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-mono font-semibold transition-colors cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" />
        {downloading ? "Hazırlanıyor..." : "WA Durum Kartı (9:16 PNG)"}
      </button>

      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#e2dfd7] bg-[#faf9f6] hover:bg-[#efede7] text-xs font-mono font-semibold text-[#1e3a5f] transition-colors cursor-pointer"
      >
        {copied ? (
          <>
            <Check className="w-3.5 h-3.5 text-emerald-700" />
            Kopyalandı
          </>
        ) : (
          <>
            <Copy className="w-3.5 h-3.5" />
            Linki Kopyala
          </>
        )}
      </button>
    </div>
  );
}
