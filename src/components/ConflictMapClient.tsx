"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type { ConflictLevel, ConflictPayload } from "@/lib/conflicts";

declare global {
  interface Window {
    Plotly?: {
      react: (
        el: HTMLElement,
        data: unknown[],
        layout: Record<string, unknown>,
        config?: Record<string, unknown>
      ) => void;
    };
  }
}

const LEVEL_META: Record<
  ConflictLevel,
  { color: string; badge: string; label: string }
> = {
  AKTIF_CATISMA: {
    color: "#dc2626",
    badge: "bg-red-100 text-red-800 border-red-200",
    label: "Aktif Çatışma",
  },
  TIRMANMA_GERILIM: {
    color: "#d97706",
    badge: "bg-amber-100 text-amber-800 border-amber-200",
    label: "Tırmanma / Askeri Gerilim",
  },
  ATESKES_DEESKALASYON: {
    color: "#059669",
    badge: "bg-emerald-100 text-emerald-800 border-emerald-200",
    label: "Ateşkes / Deeskalasyon",
  },
};

export default function ConflictMapClient({
  data,
}: {
  data: ConflictPayload;
}) {
  const [levelFilter, setLevelFilter] = useState<"ALL" | ConflictLevel>("ALL");
  const [theaterFilter, setTheaterFilter] = useState<string>("ALL");
  const [query, setQuery] = useState("");
  const [darkTheme, setDarkTheme] = useState(false);
  const [plotlyReady, setPlotlyReady] = useState(false);
  const mapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("conflict_map_theme");
      if (saved === "dark") setDarkTheme(true);
    } catch {
      /* ignore */
    }
    if (window.Plotly) {
      setPlotlyReady(true);
      return;
    }
    const existing = document.getElementById("plotly-cdn-radar");
    if (existing) {
      existing.addEventListener("load", () => setPlotlyReady(true));
      return;
    }
    const script = document.createElement("script");
    script.id = "plotly-cdn-radar";
    script.src = "https://cdn.plot.ly/plotly-2.32.0.min.js";
    script.async = true;
    script.onload = () => setPlotlyReady(true);
    document.head.appendChild(script);
  }, []);

  const toggleTheme = () => {
    setDarkTheme((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("conflict_map_theme", next ? "dark" : "light");
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const theaterList = useMemo(
    () => Array.from(new Set(data.events.map((e) => e.theater))),
    [data.events]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.events.filter((e) => {
      if (levelFilter !== "ALL" && e.level !== levelFilter) return false;
      if (theaterFilter !== "ALL" && e.theater !== theaterFilter) return false;
      if (!q) return true;
      return `${e.title} ${e.theater} ${e.country} ${e.chokepointImpact} ${e.sourceName}`
        .toLowerCase()
        .includes(q);
    });
  }, [data.events, levelFilter, theaterFilter, query]);

  useEffect(() => {
    if (!plotlyReady || !mapRef.current || !window.Plotly) return;
    const levels: ConflictLevel[] = [
      "AKTIF_CATISMA",
      "TIRMANMA_GERILIM",
      "ATESKES_DEESKALASYON",
    ];
    const traces = levels
      .map((lvl) => {
        const items = filtered.filter((e) => e.level === lvl);
        if (!items.length) return null;
        return {
          type: "scattergeo",
          mode: "markers",
          name: LEVEL_META[lvl].label,
          lat: items.map((i) => i.lat),
          lon: items.map((i) => i.lon),
          text: items.map(
            (i) =>
              `<b>${i.theater}</b> (${i.date})<br>${i.levelLabel} · Boğaz: ${i.chokepointImpact}<br>${i.title.slice(
                0,
                100
              )}${i.title.length > 100 ? "..." : ""}<br><i>${i.sourceName}</i>`
          ),
          hoverinfo: "text",
          marker: {
            size: lvl === "AKTIF_CATISMA" ? 13 : 10,
            color: LEVEL_META[lvl].color,
            opacity: 0.9,
            line: { color: darkTheme ? "#0f172a" : "#ffffff", width: 1.5 },
          },
        };
      })
      .filter(Boolean);

    window.Plotly.react(
      mapRef.current,
      traces,
      {
        margin: { t: 10, b: 10, l: 8, r: 8 },
        paper_bgcolor: darkTheme ? "#0f172a" : "#ffffff",
        plot_bgcolor: darkTheme ? "#0f172a" : "#ffffff",
        font: { color: darkTheme ? "#e2e8f0" : "#1e293b", size: 11 },
        legend: { orientation: "h", y: -0.05, x: 0.5, xanchor: "center" },
        geo: {
          projection: { type: "natural earth" },
          showframe: false,
          showcoastlines: true,
          coastlinecolor: darkTheme ? "#334155" : "#cbd5e1",
          showland: true,
          landcolor: darkTheme ? "#1e293b" : "#f1f5f9",
          showocean: true,
          oceancolor: darkTheme ? "#0b1220" : "#e0f2fe",
          showcountries: true,
          countrycolor: darkTheme ? "#475569" : "#cbd5e1",
          bgcolor: darkTheme ? "#0f172a" : "#ffffff",
        },
      },
      { responsive: true, displayModeBar: false }
    );
  }, [plotlyReady, filtered, darkTheme]);

  const shellClass = darkTheme
    ? "bg-[#0b1220] text-[#e2e8f0] border-[#1e293b]"
    : "bg-white text-[#1e293b] border-[#e2dfd7]";
  const cardClass = darkTheme
    ? "bg-[#111827] border-[#1f2937] text-[#e2e8f0]"
    : "bg-white border-[#e2dfd7] text-[#1e293b]";
  const mutedClass = darkTheme ? "text-[#94a3b8]" : "text-[#64748b]";

  return (
    <div className={`rounded-2xl border p-4 sm:p-6 transition-colors ${shellClass}`}>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-current/10 pb-5">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#8b1e3f] font-semibold">
            8 STRATEJİK CEPHE · GÜNLÜK KÜRESEL ÇATIŞMA &amp; GERİLİM RADARI
          </div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold mt-1">
            Küresel Çatışma, Gerilim &amp; Savaş Haritası
          </h1>
          <p className={`text-xs sm:text-sm mt-1.5 max-w-3xl ${mutedClass}`}>
            Hürmüz, Kızıldeniz, Levant, Karadeniz, Türkiye Sınır/Kafkasya, Sudan,
            Tayvan ve Güney Asya cephelerinden son 7 günün doğrulanmış kinetik
            çatışma, askeri gerilim ve ateşkes gelişmeleri.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold ${
              darkTheme
                ? "bg-[#1e293b] border-[#334155] text-[#f8fafc]"
                : "bg-[#f8fafc] border-[#cbd5e1] text-[#1e293b]"
            }`}
          >
            {darkTheme ? "☀️ Aydınlık Tema" : "🌙 Karanlık Tema"}
          </button>
          <span className="px-2.5 py-1.5 rounded-lg bg-[#1e3a5f] text-white text-[11px] font-mono">
            {data.scheduleTsi}
          </span>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-5">
        <div className={`rounded-xl border p-3 ${cardClass}`}>
          <div className={`text-[11px] font-mono ${mutedClass}`}>TOPLAM OLAY</div>
          <div className="text-2xl font-bold mt-0.5">{data.summary.totalEvents}</div>
        </div>
        <div className={`rounded-xl border p-3 ${cardClass}`}>
          <div className="text-[11px] font-mono text-red-600 font-semibold">AKTİF ÇATIŞMA</div>
          <div className="text-2xl font-bold mt-0.5">{data.summary.activeConflict}</div>
        </div>
        <div className={`rounded-xl border p-3 ${cardClass}`}>
          <div className="text-[11px] font-mono text-amber-600 font-semibold">TIRMANMA / GERİLİM</div>
          <div className="text-2xl font-bold mt-0.5">{data.summary.escalation}</div>
        </div>
        <div className={`rounded-xl border p-3 ${cardClass}`}>
          <div className="text-[11px] font-mono text-emerald-600 font-semibold">ATEŞKES / DİYALOG</div>
          <div className="text-2xl font-bold mt-0.5">{data.summary.deescalation}</div>
        </div>
        <div className={`rounded-xl border p-3 col-span-2 sm:col-span-1 ${cardClass}`}>
          <div className={`text-[11px] font-mono ${mutedClass}`}>SON GÜNCELLEME</div>
          <div className="text-xs font-mono font-semibold mt-1.5">{data.updatedAtTsi}</div>
        </div>
      </div>

      {/* World Map */}
      <div className={`mt-5 rounded-xl border overflow-hidden ${cardClass}`}>
        <div className="px-4 py-2.5 border-b border-current/10 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider">
            Etkileşimli Küresel Çatışma &amp; Askeri Gerilim Haritası ({filtered.length} olay)
          </span>
          <span className={`text-[11px] font-mono ${mutedClass}`}>
            Noktaların üzerine gelerek cephe ve boğaz etkisini inceleyin
          </span>
        </div>
        <div ref={mapRef} className="w-full h-[320px] sm:h-[420px]" />
      </div>

      {/* Filters */}
      <div className="mt-5 flex flex-col sm:flex-row flex-wrap gap-2.5 items-stretch sm:items-center justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(["ALL", "AKTIF_CATISMA", "TIRMANMA_GERILIM", "ATESKES_DEESKALASYON"] as const).map(
            (lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border ${
                  levelFilter === lvl
                    ? "bg-[#1e3a5f] text-white border-[#1e3a5f]"
                    : darkTheme
                    ? "bg-[#111827] border-[#334155] text-[#cbd5e1]"
                    : "bg-[#f8fafc] border-[#cbd5e1] text-[#334155]"
                }`}
              >
                {lvl === "ALL" ? "Tümü" : LEVEL_META[lvl].label}
              </button>
            )
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <select
            value={theaterFilter}
            onChange={(e) => setTheaterFilter(e.target.value)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono ${
              darkTheme
                ? "bg-[#111827] border-[#334155] text-[#f8fafc]"
                : "bg-white border-[#cbd5e1] text-[#1e293b]"
            }`}
          >
            <option value="ALL">Tüm Cepheler ({theaterList.length})</option>
            {theaterList.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cephe, ülke, boğaz veya kaynak ara..."
            className={`px-3 py-1.5 rounded-lg border text-xs min-w-[210px] ${
              darkTheme
                ? "bg-[#111827] border-[#334155] text-[#f8fafc]"
                : "bg-white border-[#cbd5e1] text-[#1e293b]"
            }`}
          />
        </div>
      </div>

      {/* Event Cards */}
      <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filtered.map((ev) => (
          <article key={ev.id} className={`rounded-xl border p-4 ${cardClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`px-2 py-0.5 rounded border text-[10px] font-mono font-semibold ${
                    LEVEL_META[ev.level].badge
                  }`}
                >
                  {ev.levelLabel}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-500/15 text-[10px] font-mono font-semibold">
                  {ev.theater}
                </span>
              </div>
              <time className={`text-[11px] font-mono ${mutedClass}`}>{ev.date}</time>
            </div>

            <h2 className="font-serif-editorial text-base font-bold mt-2 leading-snug">
              {ev.title}
            </h2>

            <div className="mt-3 pt-2.5 border-t border-current/10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              <span className={mutedClass}>
                Etkilenen Boğaz: <strong>{ev.chokepointImpact}</strong>
              </span>
              <a
                href={ev.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#8b1e3f] hover:underline"
              >
                {ev.sourceName} ↗
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
