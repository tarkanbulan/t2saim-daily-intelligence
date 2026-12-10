"use client";

import { useEffect, useState } from "react";
import { Check, Link2, Maximize2 } from "lucide-react";

interface SpecialWhatsappShareBarProps {
  title: string;
  summary: string;
  publishDate: string;
  route: string;
  slug: string;
  fullscreenHref?: string;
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
  fullscreenHref,
}: SpecialWhatsappShareBarProps) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [isEn, setIsEn] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("site_lang");
    const docLang = document.documentElement.lang || "";
    const urlLang = new URLSearchParams(window.location.search).get("lang");
    setIsEn(urlLang === "en" || saved === "en-US" || docLang.toLowerCase().startsWith("en"));
  }, []);

  const fullUrl = `${SITE_ORIGIN}${route.startsWith("/") ? route : `/${route}`}`;
  const waText = isEn
    ? `📊 ${title}\n\n${summary}\n\n🔗 Interactive Report: ${fullUrl}`
    : `📊 ${title}\n\n${summary}\n\n🔗 Etkileşimli Rapor: ${fullUrl}`;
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
      // Fallback: ignore silently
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
      ctx.roundRect(80, 120, 620, 64, 32);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fcd34d";
      ctx.font = "bold 28px monospace";
      ctx.fillText(
        isEn
          ? `SPECIAL INTELLIGENCE BRIEF · ${publishDate}`
          : `ÖZEL ARAŞTIRMA DOSYASI · ${publishDate}`,
        114,
        162
      );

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

      // Özet kutusu (alt bantla çakışmayacak dinamik yükseklik)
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
      ctx.fillText(
        isEn ? "READ FULL INTERACTIVE REPORT" : "ETKİLEŞİMLİ TAM RAPORU OKU",
        120,
        1615
      );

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
      ctx.fillText(
        isEn
          ? "Daily Strategic Intelligence · Open-Source Research Platform"
          : "Günlük Stratejik İstihbarat · Açık Kaynak İnceleme Platformu",
        80,
        1845
      );

      const link = document.createElement("a");
      link.download = `${slug}-wa-durum-9x16.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } finally {
      setTimeout(() => setDownloading(false), 600);
    }
  };

  return (
    <div
      className="inline-flex items-center gap-1.5 shrink-0 notranslate"
      translate="no"
    >
      {/* 1. Green WhatsApp icon */}
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        title={isEn ? "Share on WhatsApp" : "WhatsApp'ta Paylaş"}
        aria-label={isEn ? "Share on WhatsApp" : "WhatsApp'ta Paylaş"}
        className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white transition-colors shadow-xs"
      >
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className="w-4 h-4"
          aria-hidden="true"
        >
          <path d="M12.03 2C6.51 2 2.04 6.47 2.04 12c0 1.76.46 3.48 1.33 4.99L2 22l5.15-1.35A9.93 9.93 0 0 0 12.03 22c5.52 0 9.99-4.47 9.99-10S17.55 2 12.03 2Zm5.82 14.12c-.25.7-1.45 1.34-2.01 1.42-.52.08-1.18.11-1.91-.12-.44-.14-1.01-.33-1.74-.64-3.06-1.32-5.06-4.41-5.21-4.61-.15-.2-1.24-1.65-1.24-3.15 0-1.5.79-2.24 1.07-2.55.28-.31.61-.39.82-.39.2 0 .41 0 .59.01.19.01.45-.07.7.53.26.62.88 2.15.96 2.31.08.16.13.34.03.55-.1.2-.15.33-.31.51-.15.18-.32.4-.46.54-.15.15-.31.31-.13.62.18.31.79 1.3 1.7 2.11 1.17 1.04 2.15 1.36 2.46 1.52.31.15.49.13.67-.08.18-.2.77-.9.98-1.21.2-.31.41-.26.69-.15.28.1 1.79.84 2.1 1 .31.15.51.23.59.36.07.13.07.75-.18 1.45Z" />
        </svg>
      </a>

      {/* 2. Small vertical rectangle WA 9:16 PNG */}
      <button
        type="button"
        onClick={handleDownloadStatusPng}
        disabled={downloading}
        title={
          isEn
            ? "Download WA Status Card (9:16 PNG)"
            : "WA Durum Kartı (9:16 PNG İndir)"
        }
        aria-label={
          isEn
            ? "Download WA Status Card (9:16 PNG)"
            : "WA Durum Kartı (9:16 PNG İndir)"
        }
        className="inline-flex items-center justify-center gap-1 h-8 px-2 rounded-lg border border-[#065f46] bg-[#ecfdf5] hover:bg-[#d1fae5] text-[#065f46] text-[10px] font-mono font-bold transition-colors cursor-pointer disabled:opacity-50"
      >
        <span
          className="inline-block w-2.5 h-4 rounded-[2px] border-[1.5px] border-[#065f46] bg-[#16a34a]/20"
          aria-hidden="true"
        />
        <span>{downloading ? "…" : "PNG"}</span>
      </button>

      {/* 3. Link copy icon */}
      <button
        type="button"
        onClick={handleCopy}
        title={
          copied
            ? isEn
              ? "Copied!"
              : "Kopyalandı!"
            : isEn
            ? "Copy Link"
            : "Linki Kopyala"
        }
        aria-label={
          copied
            ? isEn
              ? "Copied"
              : "Kopyalandı"
            : isEn
            ? "Copy Link"
            : "Linki Kopyala"
        }
        className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-colors cursor-pointer ${
          copied
            ? "border-[#065f46] bg-[#ecfdf5] text-[#065f46]"
            : "border-[#cbd5e1] bg-[#f8fafc] hover:bg-[#e2e8f0] text-[#0b1628]"
        }`}
      >
        {copied ? (
          <Check className="w-4 h-4" />
        ) : (
          <Link2 className="w-4 h-4" />
        )}
      </button>

      {/* 4. Fullscreen icon [ ] */}
      {fullscreenHref && (
        <a
          href={fullscreenHref}
          target="_blank"
          rel="noopener noreferrer"
          title={isEn ? "Open Fullscreen" : "Tam Ekran Aç"}
          aria-label={isEn ? "Open Fullscreen" : "Tam Ekran Aç"}
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#0b1628] hover:bg-[#1e3a5f] text-white transition-colors shadow-xs"
        >
          <Maximize2 className="w-4 h-4" />
        </a>
      )}
    </div>
  );
}
