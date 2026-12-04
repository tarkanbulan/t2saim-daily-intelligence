"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type { InterdictionPayload, VectorType } from "@/lib/interdiction";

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

const VECTOR_META: Record<
  VectorType,
  { label: string; color: string; badge: string }
> = {
  A: {
    label: "Vektör A · Resmi Yaptırımlar (OFAC / FinCEN / BM)",
    color: "#dc2626",
    badge: "bg-red-100 text-red-800 border-red-200",
  },
  B: {
    label: "Vektör B · Büyük Veri Sızıntıları (DDoSecrets / ICIJ / OCCRP)",
    color: "#2563eb",
    badge: "bg-blue-100 text-blue-800 border-blue-200",
  },
  C: {
    label: "Vektör C · Zincir İçi / TRC-20 Kara Liste Akışı",
    color: "#d97706",
    badge: "bg-amber-100 text-amber-800 border-amber-200",
  },
};

export default function InterdictionRadarClient({
  data,
}: {
  data: InterdictionPayload;
}) {
  const [vectorFilter, setVectorFilter] = useState<"ALL" | VectorType | "TR_LEGAL">("ALL");
  const [countryFilter, setCountryFilter] = useState<string>("ALL");
  const [query, setQuery] = useState("");
  const [darkMap, setDarkMap] = useState(false);
  const [plotlyReady, setPlotlyReady] = useState(false);
  const mapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("interdiction_radar_theme");
      if (saved === "dark") setDarkMap(true);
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
    setDarkMap((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("interdiction_radar_theme", next ? "dark" : "light");
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const countries = useMemo(() => {
    const set = new Set(data.alerts.map((a) => a.country));
    return Array.from(set).sort((a, b) => a.localeCompare(b, "tr"));
  }, [data.alerts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.alerts.filter((a) => {
      if (vectorFilter === "TR_LEGAL") {
        const hayTr = `${a.country} ${a.vectorLabel} ${a.title} ${a.summary} ${a.entities.join(" ")}`.toLowerCase();
        const isTr = a.iso3 === "TUR" || hayTr.includes("türkiye") || hayTr.includes("turkey") || hayTr.includes("halkbank") || hayTr.includes("masak") || hayTr.includes("tahkim") || hayTr.includes("icsid");
        if (!isTr) return false;
      } else if (vectorFilter !== "ALL" && a.vector !== vectorFilter) {
        return false;
      }
      if (countryFilter !== "ALL" && a.country !== countryFilter) return false;
      if (!q) return true;
      const hay = [
        a.title,
        a.summary,
        a.agency,
        a.country,
        a.entities.join(" "),
        a.sourceName,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [data.alerts, vectorFilter, countryFilter, query]);

  useEffect(() => {
    if (!plotlyReady || !mapRef.current || !window.Plotly) return;
    const traces: unknown[] = (["A", "B", "C"] as VectorType[])
      .map((vec) => {
        const items = filtered.filter((a) => a.vector === vec);
        if (items.length === 0) return null;
        return {
          type: "scattergeo",
          mode: "markers",
          name: `Vektör ${vec}`,
          lat: items.map((i) => i.lat),
          lon: items.map((i) => i.lon),
          text: items.map(
            (i) =>
              `<b>${i.country}</b> (${i.date})<br>${i.agency}<br>${i.title.slice(
                0,
                95
              )}${i.title.length > 95 ? "..." : ""}`
          ),
          hoverinfo: "text",
          marker: {
            size: items.map((i) => (i.severity === "critical" ? 13 : 10)),
            color: VECTOR_META[vec].color,
            opacity: 0.9,
            line: { color: darkMap ? "#0f172a" : "#ffffff", width: 1.5 },
          },
        };
      })
      .filter(Boolean);

    const layout: Record<string, unknown> = {
      margin: { t: 10, b: 10, l: 8, r: 8 },
      paper_bgcolor: darkMap ? "#0f172a" : "#ffffff",
      plot_bgcolor: darkMap ? "#0f172a" : "#ffffff",
      font: { color: darkMap ? "#e2e8f0" : "#1e293b", size: 11 },
      legend: {
        orientation: "h",
        y: -0.05,
        x: 0.5,
        xanchor: "center",
      },
      geo: {
        projection: { type: "natural earth" },
        showframe: false,
        showcoastlines: true,
        coastlinecolor: darkMap ? "#334155" : "#cbd5e1",
        showland: true,
        landcolor: darkMap ? "#1e293b" : "#f1f5f9",
        showocean: true,
        oceancolor: darkMap ? "#0b1220" : "#e0f2fe",
        showcountries: true,
        countrycolor: darkMap ? "#475569" : "#cbd5e1",
        bgcolor: darkMap ? "#0f172a" : "#ffffff",
      },
    };

    window.Plotly.react(mapRef.current, traces, layout, {
      responsive: true,
      displayModeBar: false,
    });
  }, [plotlyReady, filtered, darkMap]);

  const shellClass = darkMap
    ? "bg-[#0b1220] text-[#e2e8f0] border-[#1e293b]"
    : "bg-white text-[#1e293b] border-[#e2dfd7]";
  const cardClass = darkMap
    ? "bg-[#111827] border-[#1f2937] text-[#e2e8f0]"
    : "bg-white border-[#e2dfd7] text-[#1e293b]";
  const mutedClass = darkMap ? "text-[#94a3b8]" : "text-[#64748b]";

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-6 transition-colors ${shellClass}`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-current/10 pb-5">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#8b1e3f] font-semibold">
            KÜRESEL YAPTIRIM, SIZINTI &amp; ZİNCİR İÇİ MÜDAHALE RADARI
          </div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold mt-1">
            Vektör A / B / C Otomatik Takip Paneli
          </h1>
          <p className={`text-xs sm:text-sm mt-1.5 max-w-3xl ${mutedClass}`}>
            US OFAC, FinCEN, BM Güvenlik Konseyi, DDoSecrets, ICIJ/OCCRP ve
            kamusal zincir içi kara liste akışlarından yalnızca birincil
            doğrulanabilir olaylar derlenir. Yapay veya sentetik skor üretilmez.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold transition-colors ${
              darkMap
                ? "bg-[#1e293b] border-[#334155] text-[#f8fafc] hover:bg-[#334155]"
                : "bg-[#f8fafc] border-[#cbd5e1] text-[#1e293b] hover:bg-[#f1f5f9]"
            }`}
          >
            {darkMap ? "☀️ Aydınlık Tema" : "🌙 Karanlık Tema"}
          </button>
          <span className="px-2.5 py-1.5 rounded-lg bg-[#1e3a5f] text-white text-[11px] font-mono">
            {data.scheduleTsi}
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-5">
        <div className={`rounded-xl border p-3 ${cardClass}`}>
          <div className={`text-[11px] font-mono ${mutedClass}`}>TOPLAM KAYIT</div>
          <div className="text-2xl font-bold mt-0.5">{data.alerts.length}</div>
        </div>
        <div className={`rounded-xl border p-3 ${cardClass}`}>
          <div className="text-[11px] font-mono text-red-600 font-semibold">
            VEKTÖR A · YAPTIRIM
          </div>
          <div className="text-2xl font-bold mt-0.5">
            {data.alerts.filter((a) => a.vector === "A").length}
          </div>
        </div>
        <div className={`rounded-xl border p-3 ${cardClass}`}>
          <div className="text-[11px] font-mono text-blue-600 font-semibold">
            VEKTÖR B · SIZINTI
          </div>
          <div className="text-2xl font-bold mt-0.5">
            {data.alerts.filter((a) => a.vector === "B").length}
          </div>
        </div>
        <div className={`rounded-xl border p-3 ${cardClass}`}>
          <div className="text-[11px] font-mono text-amber-600 font-semibold">
            VEKTÖR C · ZİNCİR İÇİ
          </div>
          <div className="text-2xl font-bold mt-0.5">
            {data.alerts.filter((a) => a.vector === "C").length}
          </div>
        </div>
        <div className={`rounded-xl border p-3 col-span-2 sm:col-span-1 ${cardClass}`}>
          <div className={`text-[11px] font-mono ${mutedClass}`}>SON GÜNCELLEME</div>
          <div className="text-xs font-mono font-semibold mt-1.5">
            {data.updatedAtTsi}
          </div>
        </div>
      </div>

      {/* Interactive World Map */}
      <div className={`mt-5 rounded-xl border overflow-hidden ${cardClass}`}>
        <div className="px-4 py-2.5 border-b border-current/10 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider">
            Etkileşimli Küresel Müdahale &amp; Sızıntı Haritası ({filtered.length}{" "}
            olay)
          </span>
          <span className={`text-[11px] font-mono ${mutedClass}`}>
            Noktaların üzerine gelerek kurum ve olay özetini inceleyebilirsiniz
          </span>
        </div>
        <div
          ref={mapRef}
          className="w-full h-[320px] sm:h-[420px]"
          aria-label="Küresel Yaptırım ve Sızıntı Dünya Haritası"
        />
      </div>

      {/* Filters */}
      <div className="mt-5 flex flex-col sm:flex-row flex-wrap gap-2.5 items-stretch sm:items-center justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(["ALL", "TR_LEGAL", "A", "B", "C"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setVectorFilter(v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                vectorFilter === v
                  ? v === "TR_LEGAL"
                    ? "bg-[#8b1e3f] text-white border-[#8b1e3f]"
                    : "bg-[#1e3a5f] text-white border-[#1e3a5f]"
                  : darkMap
                  ? "bg-[#111827] border-[#334155] text-[#cbd5e1] hover:bg-[#1e293b]"
                  : "bg-[#f8fafc] border-[#cbd5e1] text-[#334155] hover:bg-[#f1f5f9]"
              }`}
            >
              {v === "ALL"
                ? "Tümü"
                : v === "TR_LEGAL"
                ? "🇹🇷 Türkiye Hukuk, Tahkim & Halkbank"
                : `Vektör ${v}`}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <select
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono ${
              darkMap
                ? "bg-[#111827] border-[#334155] text-[#f8fafc]"
                : "bg-white border-[#cbd5e1] text-[#1e293b]"
            }`}
          >
            <option value="ALL">Tüm Ülkeler ({countries.length})</option>
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Kurum, şirket, ülke veya karar ara..."
            className={`px-3 py-1.5 rounded-lg border text-xs min-w-[220px] ${
              darkMap
                ? "bg-[#111827] border-[#334155] text-[#f8fafc] placeholder:text-[#64748b]"
                : "bg-white border-[#cbd5e1] text-[#1e293b] placeholder:text-[#94a3b8]"
            }`}
          />
        </div>
      </div>

      {/* Alert Cards */}
      <div className="mt-5 grid grid-cols-1 gap-3.5">
        {filtered.length === 0 ? (
          <div className={`rounded-xl border p-6 text-center text-sm ${cardClass}`}>
            Seçili filtrelerle eşleşen kayıt bulunamadı.
          </div>
        ) : (
          filtered.map((item) => (
            <article
              key={item.id}
              className={`rounded-xl border p-4 transition-colors ${cardClass}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-mono font-semibold ${
                      VECTOR_META[item.vector].badge
                    }`}
                  >
                    Vektör {item.vector} · {item.vectorLabel}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-500/15 text-[11px] font-mono font-semibold">
                    {item.country} ({item.iso3})
                  </span>
                  <span className={`text-[11px] font-mono ${mutedClass}`}>
                    {item.agency}
                  </span>
                </div>
                <time className={`text-xs font-mono ${mutedClass}`}>
                  {item.date}
                </time>
              </div>

              <h2 className="font-serif-editorial text-lg font-bold mt-2 leading-snug">
                {item.title}
              </h2>

              <p className={`text-sm mt-1.5 leading-relaxed ${mutedClass}`}>
                {item.summary}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-current/10">
                <div className="flex flex-wrap gap-1.5">
                  {item.entities.map((ent) => (
                    <span
                      key={ent}
                      className="px-2 py-0.5 rounded bg-slate-500/10 text-[11px] font-mono"
                    >
                      {ent}
                    </span>
                  ))}
                </div>
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-mono font-semibold text-[#8b1e3f] hover:underline"
                >
                  Birincil Kaynak: {item.sourceName} ↗
                </a>
              </div>
            </article>
          ))
        )}
      </div>

      {/* Live Feed Health Telemetry */}
      <div className={`mt-6 rounded-xl border p-4 ${cardClass}`}>
        <div className="text-xs font-mono font-semibold uppercase tracking-wider mb-3">
          Otomatik Kaynak Akış Durumu (GCP Günlük Çekim Telemetrisi)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {data.feeds.map((f) => (
            <div
              key={f.id}
              className="rounded-lg border border-current/10 p-2.5 flex items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <div className="font-semibold truncate">{f.name}</div>
                <div className={`text-[11px] font-mono ${mutedClass}`}>
                  Vektör {f.vector} · {f.itemsFetched} kayıt
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold shrink-0 ${
                  f.status === "ok"
                    ? "bg-emerald-100 text-emerald-800"
                    : f.status === "seeded"
                    ? "bg-slate-100 text-slate-700"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {f.status.toUpperCase()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
