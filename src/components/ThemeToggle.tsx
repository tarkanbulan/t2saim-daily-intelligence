"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("site_theme");
    const isDark = saved === "dark";
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    window.localStorage.setItem("site_theme", next ? "dark" : "light");
    document.documentElement.classList.toggle("dark", next);
    window.dispatchEvent(
      new CustomEvent("t2saim-theme-change", { detail: { dark: next } })
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={dark}
      title={dark ? "Aydınlık Moda Geç" : "Karanlık Moda Geç"}
      aria-label={dark ? "Aydınlık Moda Geç" : "Karanlık Moda Geç"}
      className="inline-flex items-center justify-center gap-1 min-h-[32px] px-2.5 py-1 rounded-lg border border-[#cbd5e1] bg-[#f8fafc] hover:bg-[#e2e8f0] text-[#0b1628] text-[11px] font-mono font-bold transition-colors cursor-pointer notranslate"
      translate="no"
    >
      {dark ? (
        <>
          <Sun className="w-3.5 h-3.5 text-amber-500" />
          <span className="hidden sm:inline">Aydınlık</span>
        </>
      ) : (
        <>
          <Moon className="w-3.5 h-3.5 text-[#1e3a5f]" />
          <span className="hidden sm:inline">Karanlık</span>
        </>
      )}
    </button>
  );
}
