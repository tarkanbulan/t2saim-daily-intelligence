"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type { ChokepointPayload, ChokepointStatus } from "@/lib/chokepoints";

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

const STATUS_STYLE: Record<
  ChokepointStatus,
  { color: string; badge: string; label: string }
> = {
  CRITICAL_STRESS: {
    color: "#dc2626",
    badge: "bg-red-100 text-red-800 border-red-200",
    label: "KRİTİK DARBOĞAZ STRESİ",
  },
  ELEVATED_STRESS: {
    color: "#d97706",
    badge: "bg-amber-100 text-amber-800 border-amber-200",
    label: "DÜŞÜŞ / STRES UYARISI",
  },
  REROUTING_SPIKE: {
    color: "#7c3aed",
    badge: "bg-purple-100 text-purple-800 border-purple-200",
    label: "ROTA KAYMASI / YIĞILMA",
  },
  NORMAL: {
    color: "#059669",
    badge: "bg-emerald-100 text-emerald-800 border-emerald-200",
    label: "NORMAL SEYİR",
  },
};

export default function ChokepointRadarClient({
  data,
}: {
  data: ChokepointPayload;
}) {
  const [onlyCrisis, setOnlyCrisis] = useState(true);
  const [selectedId, setSelectedId] = useState<string>(
    data.chokepoints.find((c) => c.nameEn === "Strait of Hormuz")?.id ||
      data.chokepoints[0]?.id ||
      ""
  );
  const [darkTheme, setDarkTheme] = useState(false);
  const [plotlyReady, setPlotlyReady] = useState(false);
  const mapRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("chokepoint_radar_theme");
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
        localStorage.setItem("chokepoint_radar_theme", next ? "dark" : "light");
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const visible = useMemo(() => {
    if (!onlyCrisis) return data.chokepoints;
    return data.chokepoints.filter((c) => c.status !== "NORMAL");
  }, [data.chokepoints, onlyCrisis]);

  const selected = useMemo(
    () =>
      data.chokepoints.find((c) => c.id === selectedId) ||
      visible[0] ||
      data.chokepoints[0],
    [data.chokepoints, selectedId, visible]
  );

  // Render World Map
  useEffect(() => {
    if (!plotlyReady || !mapRef.current || !window.Plotly) return;
    const statuses: ChokepointStatus[] = [
      "CRITICAL_STRESS",
      "ELEVATED_STRESS",
      "REROUTING_SPIKE",
      "NORMAL",
    ];
    const traces = statuses
      .map((st) => {
        const items = visible.filter((c) => c.status === st);
        if (!items.length) return null;
        return {
          type: "scattergeo",
          mode: "markers+text",
          name: STATUS_STYLE[st].label,
          lat: items.map((i) => i.lat),
          lon: items.map((i) => i.lon),
          text: items.map((i) =>
            st !== "NORMAL" ? `${i.nameTr} (${i.pctChange7v90 > 0 ? "+" : ""}${i.pctChange7v90}%)` : ""
          ),
          textposition: "top center",
          textfont: { size: 10, color: darkTheme ? "#f8fafc" : "#0f172a" },
          hovertext: items.map(
            (i) =>
              `<b>${i.nameTr}</b> (${i.latestDate})<br>7g Ort: ${i.avg7Total} gemi | 90g Ort: ${i.avg90Total} gemi<br>Değişim: <b>${i.pctChange7v90 > 0 ? "+" : ""}${i.pctChange7v90}%</b><br>Son Gün: ${i.latestTotal} toplam (${i.latestTanker} tanker, ${i.latestContainer} konteyner)<br>${i.cargo}`
          ),
          hoverinfo: "text",
          marker: {
            size: items.map((i) => (i.status === "CRITICAL_STRESS" ? 16 : i.status === "NORMAL" ? 9 : 13)),
            color: STATUS_STYLE[st].color,
            opacity: 0.92,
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
  }, [plotlyReady, visible, darkTheme]);

  // Render 30-day trend chart for selected chokepoint
  useEffect(() => {
    if (!plotlyReady || !chartRef.current || !window.Plotly || !selected) return;
    const dates = selected.trend30.map((d) => d.date);
    window.Plotly.react(
      chartRef.current,
      [
        {
          type: "scatter",
          mode: "lines+markers",
          name: "Toplam Gemi",
          x: dates,
          y: selected.trend30.map((d) => d.total),
          line: { color: "#2563eb", width: 2.5 },
          marker: { size: 5 },
        },
        {
          type: "scatter",
          mode: "lines+markers",
          name: "Tanker",
          x: dates,
          y: selected.trend30.map((d) => d.tanker),
          line: { color: "#dc2626", width: 2 },
          marker: { size: 4 },
        },
        {
          type: "scatter",
          mode: "lines+markers",
          name: "Konteyner",
          x: dates,
          y: selected.trend30.map((d) => d.container),
          line: { color: "#d97706", width: 2 },
          marker: { size: 4 },
        },
      ],
      {
        margin: { t: 18, b: 36, l: 42, r: 16 },
        paper_bgcolor: darkTheme ? "#111827" : "#ffffff",
        plot_bgcolor: darkTheme ? "#111827" : "#ffffff",
        font: { color: darkTheme ? "#e2e8f0" : "#1e293b", size: 11 },
        legend: { orientation: "h", y: 1.15, x: 0 },
        xaxis: { gridcolor: darkTheme ? "#1f2937" : "#f1f5f9" },
        yaxis: {
          title: "Günlük Geçiş (Gemi)",
          gridcolor: darkTheme ? "#1f2937" : "#f1f5f9",
        },
      },
      { responsive: true, displayModeBar: false }
    );
  }, [plotlyReady, selected, darkTheme]);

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
            BM GLOBAL PLATFORM × IMF PORTWATCH UYDU AIS VERİSİ
          </div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold mt-1">
            Küresel Deniz Darboğazları &amp; Kriz Radarı
          </h1>
          <p className={`text-xs sm:text-sm mt-1.5 max-w-3xl ${mutedClass}`}>
            28 stratejik boğazın günlük uydu gemi geçiş sayıları (son 7 gün ortalaması
            vs. 90 günlük baz ortalama). Yüzde 30 ve üzeri düşüşler otomatik{" "}
            <strong>Kritik Darboğaz Stresi</strong> olarak işaretlenir.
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

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-5">
        <div className={`rounded-xl border p-3 ${cardClass}`}>
          <div className={`text-[11px] font-mono ${mutedClass}`}>İZLENEN BOĞAZ</div>
          <div className="text-2xl font-bold mt-0.5">{data.summary.totalChokepoints}</div>
        </div>
        <div className={`rounded-xl border p-3 ${cardClass}`}>
          <div className="text-[11px] font-mono text-red-600 font-semibold">KRİTİK STRES (≤-%30)</div>
          <div className="text-2xl font-bold mt-0.5">{data.summary.criticalStress}</div>
        </div>
        <div className={`rounded-xl border p-3 ${cardClass}`}>
          <div className="text-[11px] font-mono text-amber-600 font-semibold">DÜŞÜŞ UYARISI</div>
          <div className="text-2xl font-bold mt-0.5">{data.summary.elevatedStress}</div>
        </div>
        <div className={`rounded-xl border p-3 ${cardClass}`}>
          <div className="text-[11px] font-mono text-purple-600 font-semibold">ROTA KAYMASI (+%20)</div>
          <div className="text-2xl font-bold mt-0.5">{data.summary.reroutingSpike}</div>
        </div>
        <div className={`rounded-xl border p-3 col-span-2 sm:col-span-1 ${cardClass}`}>
          <div className={`text-[11px] font-mono ${mutedClass}`}>SON UYDU GÖZLEMİ</div>
          <div className="text-sm font-mono font-bold mt-1">{data.latestObservationDate}</div>
        </div>
      </div>

      {/* Enerji, Emtia & TCMB Kur Etki Bandı */}
      {data.energyFx &&
        (data.energyFx.usdTry !== null || data.energyFx.quotes.length > 0) && (
          <div className={`mt-5 rounded-xl border p-3.5 ${cardClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#8b1e3f]">
                ⚡ ENERJİ, EMTİA &amp; TCMB RESMİ KUR ETKİ BANDI
              </span>
              {data.energyFx.tcmbDate && (
                <span className={`text-[10px] font-mono ${mutedClass}`}>
                  TCMB Tarih: {data.energyFx.tcmbDate}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs font-mono">
              {data.energyFx.quotes.map((q) => (
                <div
                  key={q.symbol}
                  className="rounded-lg border border-current/10 p-2.5"
                >
                  <div className={`text-[10px] ${mutedClass}`}>{q.label}</div>
                  <div className="text-sm font-bold mt-0.5">
                    {q.price} <span className="text-[10px] font-normal">{q.unit}</span>
                  </div>
                  {q.pctChange !== null && (
                    <div
                      className={`text-[10px] font-semibold ${
                        q.pctChange >= 0 ? "text-red-600" : "text-emerald-600"
                      }`}
                    >
                      {q.pctChange >= 0 ? "+" : ""}
                      {q.pctChange}% (5g)
                    </div>
                  )}
                </div>
              ))}
              {data.energyFx.usdTry !== null && (
                <div className="rounded-lg border border-current/10 p-2.5">
                  <div className={`text-[10px] ${mutedClass}`}>TCMB USD/TRY</div>
                  <div className="text-sm font-bold mt-0.5">
                    {data.energyFx.usdTry.toFixed(4)} ₺
                  </div>
                  <div className={`text-[10px] ${mutedClass}`}>Resmi Satış</div>
                </div>
              )}
              {data.energyFx.eurTry !== null && (
                <div className="rounded-lg border border-current/10 p-2.5">
                  <div className={`text-[10px] ${mutedClass}`}>TCMB EUR/TRY</div>
                  <div className="text-sm font-bold mt-0.5">
                    {data.energyFx.eurTry.toFixed(4)} ₺
                  </div>
                  <div className={`text-[10px] ${mutedClass}`}>Resmi Satış</div>
                </div>
              )}
            </div>
          </div>
        )}

      {/* Filter Toggle */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setOnlyCrisis(true)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border ${
              onlyCrisis
                ? "bg-[#8b1e3f] text-white border-[#8b1e3f]"
                : darkTheme
                ? "bg-[#111827] border-[#334155] text-[#cbd5e1]"
                : "bg-[#f8fafc] border-[#cbd5e1] text-[#334155]"
            }`}
          >
            🚨 Sadece Kriz &amp; Anomali Darboğazları (
            {data.summary.criticalStress +
              data.summary.elevatedStress +
              data.summary.reroutingSpike}
            )
          </button>
          <button
            type="button"
            onClick={() => setOnlyCrisis(false)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border ${
              !onlyCrisis
                ? "bg-[#1e3a5f] text-white border-[#1e3a5f]"
                : darkTheme
                ? "bg-[#111827] border-[#334155] text-[#cbd5e1]"
                : "bg-[#f8fafc] border-[#cbd5e1] text-[#334155]"
            }`}
          >
            🌍 Tüm Boğazlar ({data.summary.totalChokepoints})
          </button>
        </div>
        <a
          href={data.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-mono text-[#8b1e3f] hover:underline"
        >
          Birincil Kaynak: IMF PortWatch ↗
        </a>
      </div>

      {/* World Map */}
      <div className={`mt-4 rounded-xl border overflow-hidden ${cardClass}`}>
        <div className="px-4 py-2.5 border-b border-current/10 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider">
            Uydu AIS Darboğaz Anomali Haritası ({visible.length} boğaz)
          </span>
          <span className={`text-[11px] font-mono ${mutedClass}`}>
            Son güncelleme: {data.updatedAtTsi}
          </span>
        </div>
        <div ref={mapRef} className="w-full h-[320px] sm:h-[410px]" />
      </div>

      {/* Selected Chokepoint 30-Day Chart */}
      {selected && (
        <div className={`mt-5 rounded-xl border p-4 ${cardClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-[#8b1e3f] font-semibold">
                SEÇİLİ BOĞAZ — SON 30 GÜN UYDU GEÇİŞ TRENDİ
              </div>
              <h2 className="font-serif-editorial text-xl font-bold">
                {selected.nameTr} ({selected.nameEn})
              </h2>
              <p className={`text-xs ${mutedClass}`}>{selected.cargo}</p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-md border text-xs font-mono font-semibold ${
                STATUS_STYLE[selected.status].badge
              }`}
            >
              {selected.statusLabel} ({selected.pctChange7v90 > 0 ? "+" : ""}
              {selected.pctChange7v90}%)
            </span>
          </div>
          <div ref={chartRef} className="w-full h-[250px] sm:h-[290px]" />
        </div>
      )}

      {/* Chokepoint Cards Grid */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {visible.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setSelectedId(c.id)}
            className={`text-left rounded-xl border p-3.5 transition-all ${cardClass} ${
              selected?.id === c.id ? "ring-2 ring-[#8b1e3f]" : "hover:border-[#8b1e3f]/50"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="font-bold text-sm">{c.nameTr}</div>
              <span
                className={`px-2 py-0.5 rounded border text-[10px] font-mono font-semibold shrink-0 ${
                  STATUS_STYLE[c.status].badge
                }`}
              >
                {c.pctChange7v90 > 0 ? "+" : ""}
                {c.pctChange7v90}%
              </span>
            </div>
            <div className={`text-[11px] mt-1 ${mutedClass}`}>{c.cargo}</div>
            <div className="grid grid-cols-3 gap-2 mt-3 pt-2.5 border-t border-current/10 text-[11px] font-mono">
              <div>
                <div className={mutedClass}>7g Ort</div>
                <div className="font-bold">{c.avg7Total}</div>
              </div>
              <div>
                <div className={mutedClass}>90g Ort</div>
                <div className="font-bold">{c.avg90Total}</div>
              </div>
              <div>
                <div className={mutedClass}>Son Tanker</div>
                <div className="font-bold">{c.latestTanker}</div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
