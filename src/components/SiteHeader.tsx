"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import BilingualToggle from "./BilingualToggle";
import ThemeToggle from "./ThemeToggle";

const NAV_LINKS = [
  {
    href: "/",
    label: "Günlük Brifing",
    cls: "bg-[#f3f1eb] hover:bg-[#e7e4dc] text-[#1e3a5f]",
  },
  {
    href: "/lm4-adli",
    label: "LM-4 Adli Medya",
    cls: "bg-[#fdf2f4] hover:bg-[#fbe3e8] text-[#8b1e3f] border border-[#f5c6d0]",
  },
  {
    href: "/yaptirim-radari",
    label: "Yaptırım Radarı",
    cls: "bg-[#fef3c7] hover:bg-[#fde68a] text-[#92400e] border border-[#fcd34d]",
  },
  {
    href: "/bogaz-radari",
    label: "Boğaz Radarı",
    cls: "bg-[#e0f2fe] hover:bg-[#bae6fd] text-[#075985] border border-[#7dd3fc]",
  },
  {
    href: "/catisma-haritasi",
    label: "Çatışma Haritası",
    cls: "bg-[#fee2e2] hover:bg-[#fecaca] text-[#991b1b] border border-[#fca5a5]",
  },
  {
    href: "/ews-takvim",
    label: "EWS 23 Ülke Takvimi",
    cls: "bg-[#1e3a5f] hover:bg-[#162c48] text-white",
  },
  {
    href: "/radar-akisi",
    label: "Canlı Akış",
    cls: "bg-[#ecfdf5] hover:bg-[#d1fae5] text-[#065f46] border border-[#6ee7b7]",
  },
  {
    href: "/ozel-konular",
    label: "Özel Konular",
    cls: "bg-[#8b1e3f] hover:bg-[#701631] text-white",
  },
  {
    href: "/katki-ve-elestiri",
    label: "Katkı & Eleştiri",
    cls: "bg-[#fef3c7] hover:bg-[#fde68a] text-[#78350f] border border-[#f59e0b]",
  },
] as const;

export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="relative lg:sticky lg:top-0 z-30 border-b border-[#e2dfd7] bg-white/95 backdrop-blur">
      <div className="max-w-6xl mx-auto px-3.5 sm:px-6 py-2.5 sm:py-3.5 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        <Link href="/" className="group flex flex-col min-w-0">
          <span className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.16em] text-[#8b1e3f] font-semibold">
            T2SAIM · OSINT &amp; STRATEJİK ÖNGÖRÜ
          </span>
          <span className="font-serif-editorial text-lg sm:text-3xl font-bold text-[#1e3a5f] group-hover:opacity-85 transition-opacity leading-tight">
            Günlük Stratejik İstihbarat
          </span>
          <span className="font-serif-editorial italic text-[11px] sm:text-sm tracking-wide mt-0.5 truncate">
            <span className="text-[#8b1e3f]">In memoriam</span>{" "}
            <span className="text-[#1e3a5f] font-semibold">Erkut Ersoy</span>{" "}
            <span className="text-[#8b1e3f]">— cum reverentia et gratitudine</span>
          </span>
        </Link>

        {/* Mobile/Tablet controls */}
        <div className="flex lg:hidden items-center gap-1.5 shrink-0">
          <ThemeToggle />
          <BilingualToggle />
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Menüyü Kapat" : "Menüyü Aç"}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-[#1e3a5f] bg-[#f3f1eb] hover:bg-[#e7e4dc] text-[#1e3a5f] text-xs font-mono font-bold cursor-pointer"
          >
            {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            <span>{menuOpen ? "Kapat" : "Menü"}</span>
          </button>
        </div>

        {/* Desktop navigation */}
        <nav className="hidden lg:flex flex-wrap items-center gap-2 sm:gap-2.5 text-xs font-mono">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${item.cls}`}
            >
              {item.label}
            </Link>
          ))}
          <ThemeToggle />
          <BilingualToggle />
        </nav>

        {/* Mobile drawer */}
        {menuOpen && (
          <nav
            aria-label="Mobil Navigasyon"
            className="lg:hidden w-full pt-2.5 mt-1 border-t border-[#e2dfd7] grid grid-cols-2 gap-2 text-xs font-mono"
          >
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`px-3 py-2 rounded-lg font-semibold text-center transition-colors ${item.cls}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}
