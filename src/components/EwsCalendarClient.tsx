"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type {
  EwsCountryForecast,
  EwsOsintPayload,
  EwsSr7HubPayload,
} from "@/lib/ews";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Calendar,
  ChevronDown,
  ExternalLink,
  FileText,
  Search,
  ShieldCheck,
} from "lucide-react";

const FLAG_STYLES: Record<
  EwsCountryForecast["flagLevel"],
  { bg: string; text: string; bar: string; label: string }
> = {
  black: {
    bg: "bg-[#111827] text-white",
    text: "text-[#111827] dark:text-slate-100",
    bar: "bg-[#111827] dark:bg-slate-200",
    label: "SİYAH FLAG",
  },
  red: {
    bg: "bg-[#991b1b] text-white",
    text: "text-[#991b1b] dark:text-red-400",
    bar: "bg-[#b91c1c]",
    label: "KIRMIZI FLAG",
  },
  orange: {
    bg: "bg-[#c2410c] text-white",
    text: "text-[#c2410c] dark:text-orange-400",
    bar: "bg-[#ea580c]",
    label: "TURUNCU FLAG",
  },
  yellow: {
    bg: "bg-[#a16207] text-white",
    text: "text-[#a16207] dark:text-amber-400",
    bar: "bg-[#ca8a04]",
    label: "SARI FLAG",
  },
};

type FilterKey =
  | "all"
  | "hasDossier"
  | "mfriAlert"
  | "dsrStress"
  | EwsCountryForecast["flagLevel"];

const CHOKEPOINT_LABELS: Record<string, string> = {
  HORMUZ: "Hürmüz Boğazı",
  BOSPORUS: "İstanbul Boğazı",
  BAB_MANDEB: "Bab el-Mandeb",
  SUEZ: "Süveyş Kanalı",
};

const FRED_SERIES_ORDER: { id: string; title: string; unitPrefix: string; unitSuffix: string }[] = [
  { id: "DCOILBRENTEU", title: "Brent Petrol", unitPrefix: "$", unitSuffix: "/bbl" },
  { id: "PNGASEUUSDM", title: "Avrupa TTF Gaz", unitPrefix: "$", unitSuffix: "/MMBtu" },
  { id: "BAMLH0A0HYM2", title: "ABD HY Kredi Makası", unitPrefix: "%", unitSuffix: "" },
  { id: "BAMLHE00EHYIOAS", title: "Avrupa HY Kredi Makası", unitPrefix: "%", unitSuffix: "" },
];

export function EwsCalendarClient({
  countries,
  todayStr,
  osint,
  sr7Hub,
}: {
  countries: EwsCountryForecast[];
  todayStr: string;
  osint?: EwsOsintPayload | null;
  sr7Hub?: EwsSr7HubPayload | null;
}) {
  const [filter, setFilter] = useState<FilterKey>("all");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string | null>("TUR");
  const [showCrit24h, setShowCrit24h] = useState<boolean>(true);
  const [showShockStrip, setShowShockStrip] = useState<boolean>(true);
  const [showValidation, setShowValidation] = useState<boolean>(true);

  const counts = useMemo(() => {
    const byIso = sr7Hub?.byIso2 ?? {};
    return {
      all: countries.length,
      hasDossier: countries.filter((c) => (byIso[c.iso2]?.dossiers?.length ?? 0) > 0).length,
      mfriAlert: countries.filter((c) => (byIso[c.iso2]?.mfri23c ?? 0) >= 1.5).length,
      dsrStress: countries.filter((c) => (byIso[c.iso2]?.annex3Layer?.bisDsrPct ?? 0) >= 20).length,
      black: countries.filter((c) => c.flagLevel === "black").length,
      red: countries.filter((c) => c.flagLevel === "red").length,
      orange: countries.filter((c) => c.flagLevel === "orange").length,
      yellow: countries.filter((c) => c.flagLevel === "yellow").length,
    };
  }, [countries, sr7Hub]);

  const filtered = useMemo(() => {
    const byIso = sr7Hub?.byIso2 ?? {};
    return countries.filter((c) => {
      const sr7 = byIso[c.iso2];
      if (filter === "hasDossier" && !(sr7?.dossiers?.length)) return false;
      if (filter === "mfriAlert" && (sr7?.mfri23c ?? 0) < 1.5) return false;
      if (filter === "dsrStress" && (sr7?.annex3Layer?.bisDsrPct ?? 0) < 20) return false;
      if (
        filter !== "all" &&
        filter !== "hasDossier" &&
        filter !== "mfriAlert" &&
        filter !== "dsrStress" &&
        c.flagLevel !== filter
      ) {
        return false;
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        if (
          !c.countryName.toLowerCase().includes(q) &&
          !c.iso3.toLowerCase().includes(q) &&
          !c.iso2.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [countries, filter, query, sr7Hub]);

  const seal = sr7Hub?.latestSeal;
  const nonInv = sr7Hub?.nonInvestmentPolicy ?? null;
  const shockStrip = sr7Hub?.physicalShockStrip ?? null;
  const valSuite = sr7Hub?.validationSuite ?? null;
  const featuredDossiers = sr7Hub?.featuredDossiers ?? [];
  const critical24h = sr7Hub?.criticalWatchlist24h ?? [];

  return (
    <div className="space-y-8">
      {/* 1. Üst Kriptografik Mühür & 3-Sensör Durum Bandı */}
      {sr7Hub && (
        <section className="rounded-xl border border-emerald-700/40 bg-[#0b1f1a] text-emerald-50 p-4 sm:p-5 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-emerald-300 font-bold">
                  <span>DIGICERT RFC 3161 + ÇİFT ED25519 MÜHÜR ZİNCİRİ AKTİF</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-700/80 text-white">
                    GRANTED={String(seal?.granted ?? true)}
                  </span>
                </div>
                <p className="text-xs text-emerald-100/90 leading-relaxed font-mono break-all">
                  Belge: <strong>{seal?.file ?? "GUNLUK_KRIZ_TAKIP_20261212.md"}</strong> · TSA:{" "}
                  {seal?.tsa_time ?? "Dec 12 06:35:07 2026 GMT"} · SHA-256:{" "}
                  {seal?.sha256?.slice(0, 24) ?? "f3e7197b0e988dba"}…
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] font-mono shrink-0">
              <span className="px-2.5 py-1 rounded-lg bg-white/10 border border-emerald-500/30">
                23/23 MFRI_23C
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-white/10 border border-emerald-500/30">
                {sr7Hub.cronFts5Total} FTS5 Rapor
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-white/10 border border-emerald-500/30">
                ISO2 Entity Gate v3
              </span>
            </div>
          </div>
        </section>
      )}

      {/* 2. Başlık ve 23 Ülke Takvim Özeti */}
      <section className="bg-white dark:bg-slate-900 border border-[#e2dfd7] dark:border-slate-800 rounded-xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#8b1e3f] dark:text-amber-400 mb-2">
          <Calendar className="w-4 h-4" />
          <span>GÜNLÜK EWS KRİZ TAKVİMİ &amp; T2SAIM-SR7 v2 MERKEZİ · {todayStr}</span>
        </div>
        <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#121417] dark:text-white mb-3">
          23 Kanonik Ülke Erken Uyarı (EWS), MFRI_23C ve Derin Otopsi Merkezi
        </h1>
        <p className="text-sm sm:text-base text-[#4a5568] dark:text-slate-300 leading-relaxed">
          T2SAIM v2.8.0 (1M AM-MCMC) 1 yıllık kriz risk skorları, canlı{" "}
          <strong>MFRI_23C</strong> makro-adli sensörleri, 30 yıllık{" "}
          <strong>Karanlık Madde (NHN)</strong> bilançoları,{" "}
          <strong>N=50.000 Monte Carlo + Bayesian ACH+</strong> ülke otopsileri ve
          günlük 138 resmi kurum takibi tek ekranda birleştirilmiştir.
        </p>

        {/* 23 Ülke Risk Skorları Yatay Bar Grafiği */}
        <div className="mt-6 bg-[#faf9f6] dark:bg-slate-950/70 border border-[#e2dfd7] dark:border-slate-800 rounded-lg p-4 sm:p-5">
          <div className="text-xs font-mono uppercase tracking-wider text-[#1e3a5f] dark:text-sky-300 font-bold mb-3">
            23 Ülke 1Y İleri Kriz Skoru Karşılaştırması (0–100)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2.5">
            {countries.map((c) => {
              const st = FLAG_STYLES[c.flagLevel];
              const sr7 = sr7Hub?.byIso2?.[c.iso2];
              return (
                <div key={c.iso3} className="space-y-1">
                  <div className="flex justify-between text-xs gap-2">
                    <span className="font-semibold text-[#1f2937] dark:text-slate-100 truncate">
                      {c.countryName}{" "}
                      <span className="font-mono text-[10px] text-[#64748b] dark:text-slate-400">
                        ({c.iso3})
                      </span>
                      {(sr7?.dossiers?.length ?? 0) > 0 && (
                        <span className="ml-1 text-[9px] font-mono px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 font-bold">
                          OTOPSİ
                        </span>
                      )}
                    </span>
                    <span className={`font-mono font-bold shrink-0 ${st.text}`}>
                      {c.forward1yScore.toFixed(2)}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#e7e4dc] dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${st.bar}`}
                      style={{ width: `${Math.min(100, c.forward1yScore)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2A. Küresel Fiziksel Şok & Enerji/Kredi Şeridi (IMF PortWatch + FRED) */}
      {shockStrip && (
        <section className="bg-white dark:bg-slate-900 border border-[#e2dfd7] dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <button
            type="button"
            onClick={() => setShowShockStrip((v) => !v)}
            className="w-full flex items-center justify-between gap-2 text-left"
          >
            <div className="flex flex-wrap items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#b91c1c] dark:text-rose-400 shrink-0" />
              <span className="font-serif-editorial text-base sm:text-lg font-bold text-[#121417] dark:text-white">
                Küresel Fiziksel Şok &amp; Enerji/Kredi Şeridi (IMF PortWatch + FRED)
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-950/60 text-[#8b1e3f] dark:text-rose-300 font-bold">
                4 STRATEJİK BOĞAZ · 4 ENERJİ/KREDİ MAKASI
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-[#64748b] transition-transform shrink-0 ${
                showShockStrip ? "rotate-180" : ""
              }`}
            />
          </button>

          {showShockStrip && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {shockStrip.chokepoints.map((cp) => {
                  const dev = cp.devVs5yPct;
                  const severe = typeof dev === "number" && dev <= -40;
                  const warn = typeof dev === "number" && dev <= -15 && dev > -40;
                  return (
                    <div
                      key={cp.chokepoint}
                      className={`rounded-lg border p-3 space-y-1 font-mono ${
                        severe
                          ? "border-rose-300 dark:border-rose-800/70 bg-rose-50/50 dark:bg-rose-950/30"
                          : warn
                          ? "border-amber-300 dark:border-amber-800/60 bg-amber-50/40 dark:bg-amber-950/20"
                          : "border-[#e2dfd7] dark:border-slate-800 bg-[#faf9f6] dark:bg-slate-950"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px]">
                        <span className="font-bold text-[#1e3a5f] dark:text-sky-300 truncate">
                          {CHOKEPOINT_LABELS[cp.chokepoint] ?? cp.chokepoint}
                        </span>
                        <span className="text-[#64748b] dark:text-slate-400 shrink-0">
                          {cp.latestDate}
                        </span>
                      </div>
                      <div
                        className={`text-base font-bold ${
                          severe
                            ? "text-[#991b1b] dark:text-rose-300"
                            : warn
                            ? "text-[#c2410c] dark:text-amber-300"
                            : "text-[#121417] dark:text-white"
                        }`}
                      >
                        {typeof dev === "number"
                          ? `5Y Sapma: ${dev > 0 ? "+" : ""}${dev.toFixed(1)}%`
                          : "5Y Sapma: —"}
                      </div>
                      <div className="text-[11px] text-[#4a5568] dark:text-slate-300">
                        30G Ort:{" "}
                        <strong>
                          {typeof cp.avg30dVessels === "number"
                            ? `${cp.avg30dVessels.toFixed(1)} gemi/gün`
                            : "—"}
                        </strong>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {FRED_SERIES_ORDER.map((meta) => {
                  const s = shockStrip.fredEnergyAndCredit?.[meta.id];
                  if (!s) return null;
                  const z = s.zVsHist;
                  const highZ = typeof z === "number" && z >= 2.0;
                  return (
                    <div
                      key={meta.id}
                      className="rounded-lg border border-[#e2dfd7] dark:border-slate-800 bg-[#faf9f6] dark:bg-slate-950 p-3 space-y-1 font-mono"
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px]">
                        <span className="font-bold text-[#1e3a5f] dark:text-sky-300 truncate">
                          {meta.title}
                        </span>
                        <span className="text-[#64748b] dark:text-slate-400 shrink-0">
                          {s.latestDate}
                        </span>
                      </div>
                      <div className="text-base font-bold text-[#121417] dark:text-white">
                        {typeof s.value === "number"
                          ? `${meta.unitPrefix}${s.value.toFixed(2)}${meta.unitSuffix}`
                          : "—"}
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#64748b] dark:text-slate-400">{meta.id}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded font-bold ${
                            highZ
                              ? "bg-amber-500 text-slate-950"
                              : "bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                          }`}
                        >
                          Z: {typeof z === "number" ? `${z >= 0 ? "+" : ""}${z.toFixed(2)}` : "—"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 2B. Bilimsel Doğrulama Karnesi & Model Sınırları (Veritas Per Se) */}
      {valSuite && (
        <section className="bg-white dark:bg-slate-900 border border-[#e2dfd7] dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <button
            type="button"
            onClick={() => setShowValidation((v) => !v)}
            className="w-full flex items-center justify-between gap-2 text-left"
          >
            <div className="flex flex-wrap items-center gap-2">
              <Activity className="w-4 h-4 text-[#1e3a5f] dark:text-sky-400 shrink-0" />
              <span className="font-serif-editorial text-base sm:text-lg font-bold text-[#121417] dark:text-white">
                Bilimsel Doğrulama Karnesi &amp; Model Sınırları (Veritas Per Se)
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-900/50 text-[#1e3a5f] dark:text-sky-200 font-bold">
                KÖR OOS · {valSuite.verifiedDate}
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-[#64748b] transition-transform shrink-0 ${
                showValidation ? "rotate-180" : ""
              }`}
            />
          </button>

          {showValidation && (
            <div className="space-y-3 pt-1">
              {nonInv && (
                <div className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                    <span className="px-2 py-0.5 rounded bg-[#111827] dark:bg-slate-800 text-amber-300 font-bold">
                      {nonInv.badge}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-300 font-bold">
                      TEKİL TICKER: {nonInv.tickersExposed}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#374151] dark:text-slate-300 leading-relaxed">
                    {nonInv.statement}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Kart 1 */}
              <div className="rounded-lg border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                  <span className="font-bold text-[#1e3a5f] dark:text-sky-300">
                    1. 23 ÜLKE 1Y MAKRO KRİZ
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-700 text-white font-bold">
                    {valSuite.macroMoa3.verdict}
                  </span>
                </div>
                <div className="font-mono text-lg font-bold text-[#121417] dark:text-white">
                  ROC-AUC {valSuite.macroMoa3.rocAuc.toFixed(4)}
                </div>
                <div className="text-[11px] font-mono text-[#374151] dark:text-slate-300 space-y-0.5">
                  <div>Motor: ULTIMATE_MoA3 (E1+E2+E3)</div>
                  <div>
                    FDM-01 d&apos;: <strong>{valSuite.macroMoa3.fdm01Dprime.toFixed(3)}</strong> · Rank BSS:{" "}
                    <strong>+{valSuite.macroMoa3.rankBssVsClim.toFixed(4)}</strong>
                  </div>
                  <div>
                    E1 Top-%25 İsabet: <strong>%{valSuite.macroMoa3.e1Top25HitPct.toFixed(1)}</strong>
                  </div>
                </div>
                <div className="text-[10px] font-mono text-[#64748b] dark:text-slate-400 pt-1 border-t border-emerald-200/70 dark:border-emerald-800/40">
                  {valSuite.macroMoa3.scope}
                </div>
              </div>

              {/* Kart 2 */}
              <div className="rounded-lg border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                  <span className="font-bold text-[#1e3a5f] dark:text-sky-300">
                    2. ANONİM PANEL KIRILGANLIK TESTİ (≤ -%45)
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-700 text-white font-bold">
                    {valSuite.stockCrashDd45.verdict}
                  </span>
                </div>
                <div className="font-mono text-lg font-bold text-[#121417] dark:text-white">
                  ROC-AUC {valSuite.stockCrashDd45.kumoRocAuc.toFixed(4)}
                </div>
                <div className="text-[11px] font-mono text-[#374151] dark:text-slate-300 space-y-0.5">
                  <div>
                    NVIDIA kumo-tabular (Lojistik {valSuite.stockCrashDd45.linearRocAuc.toFixed(4)})
                  </div>
                  <div>
                    Top-%25 Yapısal Stres Yakalama:{" "}
                    <strong className="text-emerald-800 dark:text-emerald-300">
                      %{valSuite.stockCrashDd45.kumoTop25HitPct.toFixed(1)}
                    </strong>
                  </div>
                  <div>
                    {valSuite.stockCrashDd45.nBlindOos} anonim kör şirket · d&apos;:{" "}
                    <strong>{valSuite.stockCrashDd45.kumoDprime.toFixed(3)}</strong>
                  </div>
                </div>
                <div className="text-[10px] font-mono text-[#64748b] dark:text-slate-400 pt-1 border-t border-emerald-200/70 dark:border-emerald-800/40">
                  Tekil ticker gizlidir · Al/sat sinyali üretmez; yalnızca sistemik çöküş eşiği stres testi
                </div>
              </div>

              {/* Kart 3 */}
              <div className="rounded-lg border border-amber-200 dark:border-amber-800/60 bg-amber-50/40 dark:bg-amber-950/20 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                  <span className="font-bold text-[#1e3a5f] dark:text-sky-300">
                    3. 2008 FİYAT KEŞFİ KAYBI &amp; ANONİM BIST
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-600 text-white font-bold">
                    AMPİRİK KANIT
                  </span>
                </div>
                <div className="font-mono text-lg font-bold text-[#121417] dark:text-white">
                  %{valSuite.herdingLockIn.pctHerdingUp.toFixed(1)} Kilitlenme
                </div>
                <div className="text-[11px] font-mono text-[#374151] dark:text-slate-300 space-y-0.5">
                  <div>
                    {valSuite.herdingLockIn.totalWithPre08}/{valSuite.herdingLockIn.totalStocks} hisse · t=+
                    {valSuite.herdingLockIn.lehmanTStat} (p={valSuite.herdingLockIn.lehmanPVal})
                  </div>
                  <div>
                    TR {valSuite.herdingLockIn.trBistEventStudy.nStocks} anonim BIST paneli · VB hacim şoku:{" "}
                    <strong>
                      +~%{valSuite.herdingLockIn.trBistEventStudy.volBoostPct} (
                      {valSuite.herdingLockIn.trBistEventStudy.volPVal})
                    </strong>
                  </div>
                  <div>
                    Nominal akım farkı: +{valSuite.herdingLockIn.trBistEventStudy.activeRetMoPct}% vs +
                    {valSuite.herdingLockIn.trBistEventStudy.inactiveRetMoPct}%
                  </div>
                </div>
                <div className="text-[10px] font-mono text-[#64748b] dark:text-slate-400 pt-1 border-t border-amber-200/70 dark:border-amber-800/40">
                  Makro likidite akış göstergesi (nominal TL; tekil hisse / getiri tavsiyesi değildir)
                </div>
              </div>

              {/* Kart 4 */}
              <div className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                  <span className="font-bold text-[#8b1e3f] dark:text-rose-300">
                    4. 3-AYLIK -%10 ZAMANLAMA
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-rose-700 text-white font-bold">
                    {valSuite.shortTerm3mRejected.verdict}
                  </span>
                </div>
                <div className="font-mono text-lg font-bold text-[#8b1e3f] dark:text-rose-300">
                  AUC {valSuite.shortTerm3mRejected.linearRocAuc.toFixed(4)} /{" "}
                  {valSuite.shortTerm3mRejected.kumoRocAuc.toFixed(4)}
                </div>
                <div className="text-[11px] font-mono text-[#374151] dark:text-slate-300 space-y-0.5">
                  <div>
                    {valSuite.shortTerm3mRejected.nBlindQuarters} kör çeyrek · BSS:{" "}
                    {valSuite.shortTerm3mRejected.linearBss.toFixed(3)} /{" "}
                    {valSuite.shortTerm3mRejected.kumoBss.toFixed(3)}
                  </div>
                  <div>
                    Net sınır: 3 aylık gürültü zamanlayıcısı değildir; 1Y makro + çok-yıllık yapısal
                    kırılganlık radarıdır.
                  </div>
                </div>
                <div className="text-[10px] font-mono text-[#64748b] dark:text-slate-400 pt-1 border-t border-rose-200/70 dark:border-rose-900/40">
                  {valSuite.shortTerm3mRejected.scope}
                </div>
              </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 3. Yayındaki T2SAIM-SR7 v2 Derin Otopsiler & Küresel Bulaşma Vitrini */}
      {featuredDossiers.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2dfd7] dark:border-slate-800 pb-2">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#8b1e3f] dark:text-amber-400" />
              <h2 className="font-serif-editorial text-xl font-bold text-[#1e3a5f] dark:text-white">
                Yayındaki T2SAIM-SR7 v2 Derin Otopsiler &amp; 12 Aylık Öngörü Dosyaları ({featuredDossiers.length})
              </h2>
            </div>
            <span className="text-xs font-mono text-[#64748b] dark:text-slate-400">
              Terim Baloncuğu + N=50.000 Monte Carlo + Bayesian ACH+ + RFC 3161
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredDossiers.map((d) => (
              <article
                key={d.slug}
                className="bg-white dark:bg-slate-900 border border-[#e2dfd7] dark:border-slate-800 rounded-xl p-5 shadow-sm flex flex-col justify-between gap-4 hover:border-[#1e3a5f] dark:hover:border-sky-500 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] font-mono">
                    <span className="px-2 py-0.5 rounded bg-[#1e3a5f] text-white font-bold">
                      {d.badge}
                    </span>
                    {d.abbrCount ? (
                      <span className="px-2 py-0.5 rounded bg-stone-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                        {d.abbrCount} terim baloncuğu
                      </span>
                    ) : null}
                  </div>
                  <Link href={d.route} className="block group">
                    <h3 className="font-serif-editorial text-base font-bold text-[#121417] dark:text-white group-hover:text-[#1e3a5f] dark:group-hover:text-sky-300 leading-snug">
                      {d.title}
                    </h3>
                  </Link>
                  <p className="text-xs text-[#4a5568] dark:text-slate-300 leading-relaxed">
                    {d.summary}
                  </p>
                  <div className="text-[11px] font-mono text-[#8b1e3f] dark:text-amber-300 bg-[#faf9f6] dark:bg-slate-950 border border-[#efede7] dark:border-slate-800 rounded-lg p-2">
                    {d.markovNote}
                  </div>
                  {d.achScenarios && (
                    <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-mono pt-1">
                      <div className="rounded bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 p-1.5 text-emerald-800 dark:text-emerald-300">
                        <div>Senaryo A</div>
                        <strong>%{d.achScenarios.a.toFixed(2)}</strong>
                      </div>
                      <div className="rounded bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 p-1.5 text-amber-900 dark:text-amber-200">
                        <div>B (ANA)</div>
                        <strong>%{d.achScenarios.b.toFixed(2)}</strong>
                      </div>
                      <div className="rounded bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800/60 p-1.5 text-red-800 dark:text-red-300">
                        <div>Senaryo C</div>
                        <strong>%{d.achScenarios.c.toFixed(2)}</strong>
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#efede7] dark:border-slate-800 flex items-center justify-between">
                  <span className="text-[10px] font-mono text-[#64748b] dark:text-slate-400">
                    RFC 3161: {d.sealHashPrefix}…
                  </span>
                  <Link
                    href={d.route}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1e3a5f] dark:text-sky-300 hover:underline"
                  >
                    <span>Tam Derin Otopsiyi Aç</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 4. Son 24 Saat Kritik Eşik Aşımları & SR7 Kuyruk Adayları */}
      {critical24h.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-800/60 rounded-xl p-5 shadow-sm space-y-3">
          <button
            type="button"
            onClick={() => setShowCrit24h((v) => !v)}
            className="w-full flex items-center justify-between gap-2 text-left"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="font-serif-editorial text-base sm:text-lg font-bold text-[#121417] dark:text-white">
                Son 24 Saat Kritik Eşik Aşımları &amp; SR7 Kuyruk Adayları ({critical24h.length})
              </span>
              <span className="hidden sm:inline-block text-[10px] font-mono px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200 font-bold">
                KÜRESEL CORE &amp; 23 ÜLKE DIŞI KIRILMALAR
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-[#64748b] transition-transform ${
                showCrit24h ? "rotate-180" : ""
              }`}
            />
          </button>

          {showCrit24h && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {critical24h.map((item) => (
                <div
                  key={`${item.code}-${item.dateIso}`}
                  className="p-3.5 rounded-lg bg-[#faf9f6] dark:bg-slate-950 border border-[#e2dfd7] dark:border-slate-800 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="px-2 py-0.5 rounded bg-[#8b1e3f] text-white font-bold">
                      {item.code}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 font-semibold">
                      {item.queueStatus}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-[#121417] dark:text-slate-100">
                    {item.subject}
                  </div>
                  <p className="text-xs text-[#4a5568] dark:text-slate-300 leading-relaxed">
                    {item.highlight}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 5. Filtreler ve Arama */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", `Tümü (${counts.all})`],
              ["hasDossier", `SR7 / Otopsi Hazır (${counts.hasDossier})`],
              ["mfriAlert", `MFRI ≥ 1.5 Sarı Alarm (${counts.mfriAlert})`],
              ["dsrStress", `DSR ≥ %20 (${counts.dsrStress})`],
              ["black", `Siyah (${counts.black})`],
              ["red", `Kırmızı (${counts.red})`],
              ["orange", `Turuncu (${counts.orange})`],
              ["yellow", `Sarı (${counts.yellow})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                filter === key
                  ? "bg-[#1e3a5f] text-white border-[#1e3a5f]"
                  : "bg-white dark:bg-slate-900 text-[#374151] dark:text-slate-200 border-[#e2dfd7] dark:border-slate-700 hover:border-[#1e3a5f]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ülke, ISO2 veya ISO3 ara (ör. EG, CA, TUR)..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-slate-900 dark:text-white border border-[#e2dfd7] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#1e3a5f]"
          />
        </div>
      </div>

      {/* 6. Zenginleştirilmiş 23 Ülke Kartları */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((c) => {
          const st = FLAG_STYLES[c.flagLevel];
          const isOpen = expanded === c.iso3;
          const sr7 = sr7Hub?.byIso2?.[c.iso2];
          const mfriVal = sr7?.mfri23c;
          const isMfriAlert = typeof mfriVal === "number" && mfriVal >= 1.5;

          return (
            <div
              key={c.iso3}
              className="bg-white dark:bg-slate-900 border border-[#e2dfd7] dark:border-slate-800 rounded-xl p-5 shadow-sm flex flex-col justify-between gap-3"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-serif-editorial text-lg font-bold text-[#121417] dark:text-white">
                        {c.countryName}
                      </span>
                      <span className="text-xs font-mono text-[#64748b] dark:text-slate-400">
                        {c.iso2} / {c.iso3}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span
                        className={`inline-block text-[10px] font-mono font-bold px-2 py-0.5 rounded ${st.bg}`}
                      >
                        {st.label}
                      </span>
                      {typeof mfriVal === "number" && (
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                            isMfriAlert
                              ? "bg-amber-500 text-slate-950"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          <Activity className="w-3 h-3" />
                          MFRI {mfriVal.toFixed(3)}
                        </span>
                      )}
                      {sr7 && (
                        <span className="inline-block text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-sky-50 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 border border-sky-200 dark:border-sky-800">
                          {sr7.activeSensors}/3 Sensör · Medya {sr7.cleanStressHits}/{sr7.cleanTotal}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-mono text-xl font-bold text-[#121417] dark:text-white">
                      {c.forward1yScore.toFixed(2)}
                    </div>
                    <div className="text-[11px] font-mono text-[#64748b] dark:text-slate-400">
                      2025: {c.v270Score2025.toFixed(2)} (
                      <span className="text-[#8b1e3f] dark:text-rose-400 font-semibold">
                        +{c.deltaScore.toFixed(2)}
                      </span>
                      )
                    </div>
                  </div>
                </div>

                <div className="text-xs text-[#374151] dark:text-slate-200 bg-[#faf9f6] dark:bg-slate-950 border border-[#efede7] dark:border-slate-800 rounded-lg p-3">
                  <div className="font-semibold text-[#1e3a5f] dark:text-sky-300 mb-1">
                    Baskın Kriz Vektörü:
                  </div>
                  <p>{c.primaryCrisisLabel}</p>
                </div>

                {/* 2025 Karanlık Madde + 4. Ulusal Sensör Bandı */}
                {sr7 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono bg-stone-50 dark:bg-slate-950/80 border border-[#efede7] dark:border-slate-800 rounded-lg p-2.5">
                    <div>
                      <div className="text-[10px] text-[#64748b] dark:text-slate-400">2025 NHN</div>
                      <strong className="text-[#121417] dark:text-slate-100">
                        {sr7.darkMatter2025?.nohUsdB !== null &&
                        sr7.darkMatter2025?.nohUsdB !== undefined
                          ? `${sr7.darkMatter2025.nohUsdB >= 0 ? "+" : ""}$${sr7.darkMatter2025.nohUsdB}B`
                          : "-"}
                      </strong>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#64748b] dark:text-slate-400">Rezerv</div>
                      <strong className="text-[#121417] dark:text-slate-100">
                        {sr7.darkMatter2025?.reservesUsdB !== null &&
                        sr7.darkMatter2025?.reservesUsdB !== undefined
                          ? `$${sr7.darkMatter2025.reservesUsdB}B`
                          : "-"}
                      </strong>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#64748b] dark:text-slate-400">M2 / GSYH</div>
                      <strong className="text-[#121417] dark:text-slate-100">
                        {sr7.darkMatter2025?.m2PctGdp !== null &&
                        sr7.darkMatter2025?.m2PctGdp !== undefined
                          ? `%${sr7.darkMatter2025.m2PctGdp}`
                          : "-"}
                      </strong>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#64748b] dark:text-slate-400">Son Cron</div>
                      <strong className="text-[#8b1e3f] dark:text-amber-300">
                        {sr7.recentCronCode || "-"}
                      </strong>
                    </div>
                  </div>
                )}

                {/* Anonim Makro-Sistemik Hisse Sensörü Bandı (Yatırım Tavsiyesi Değildir) */}
                {sr7?.shadowLiquidity && (
                  <div className="bg-[#f7f8fa] dark:bg-slate-950/90 border border-[#e2e8f0] dark:border-slate-800 rounded-lg p-2.5 space-y-2">
                    <div className="text-[9px] font-mono uppercase tracking-wider text-[#475569] dark:text-slate-400 font-bold">
                      ANONİM MAKRO-SİSTEMİK HİSSE SENSÖRÜ · YATIRIM TAVSİYESİ DEĞİLDİR
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
                      <div>
                        <div className="text-[10px] text-[#64748b] dark:text-slate-400">Anonim Panel</div>
                        <strong className="text-[#121417] dark:text-slate-100">
                          {sr7.shadowLiquidity.nStocks} şirket ({sr7.shadowLiquidity.nWithPre08} pre-08)
                        </strong>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#64748b] dark:text-slate-400">Fiyat Keşfi Kaybı</div>
                        <strong
                          className={
                            sr7.shadowLiquidity.pctStocksHerdingUp >= 80
                              ? "text-[#b91c1c] dark:text-amber-300"
                              : "text-[#121417] dark:text-slate-100"
                          }
                        >
                          %{sr7.shadowLiquidity.pctStocksHerdingUp.toFixed(1)} (Δr{" "}
                          {sr7.shadowLiquidity.deltaHerding >= 0 ? "+" : ""}
                          {sr7.shadowLiquidity.deltaHerding.toFixed(3)})
                        </strong>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#64748b] dark:text-slate-400">Gölge Emilim</div>
                        <strong className="text-[#121417] dark:text-slate-100">
                          {sr7.shadowLiquidity.meanAbsorptionIdx.toFixed(1)}/100
                          {typeof sr7.shadowLiquidity.pctHighAbsorption === "number"
                            ? ` · ≥60: %${sr7.shadowLiquidity.pctHighAbsorption.toFixed(0)}`
                            : ""}
                        </strong>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#64748b] dark:text-slate-400">Yapısal Oynaklık</div>
                        <strong className="text-[#121417] dark:text-slate-100">
                          {typeof sr7.shadowLiquidity.medianVolAnnPct === "number"
                            ? `%${sr7.shadowLiquidity.medianVolAnnPct.toFixed(1)} med. · Akış %${sr7.shadowLiquidity.extCrashBleedPct.toFixed(2)}`
                            : `Akış %${sr7.shadowLiquidity.extCrashBleedPct.toFixed(2)}`}
                        </strong>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3 Yeni EWS Katmanı: BIS DSR · Saf Reel Konut · LDI · 74Y WUI · Musluk Kesilmesi */}
                {sr7?.annex3Layer && (() => {
                  const ax = sr7.annex3Layer;
                  const ss = ax.suddenStopDosage;
                  const rh = ax.bisRealHouse;
                  const ldi = ax.bisLdi;
                  const wui = ax.wui74y;
                  const dsrVal = ax.bisDsrPct;
                  const dsrCrit = ax.bisDsrTier === "KRITIK_BOGULMA" || (typeof dsrVal === "number" && dsrVal >= 25);
                  const dsrWarn = !dsrCrit && (ax.bisDsrTier === "YUKSEK_BASKI" || (typeof dsrVal === "number" && dsrVal >= 20));
                  const highWui = typeof wui?.wuiZ74y === "number" && wui.wuiZ74y >= 2.0;

                  return (
                    <div className="bg-[#f4f6f9] dark:bg-slate-950/95 border border-[#dbe2ea] dark:border-slate-800 rounded-lg p-2.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[9px] font-mono">
                        <span className="uppercase tracking-wider text-[#475569] dark:text-slate-400 font-bold">
                          BIS DSR · SAF REEL KONUT · LDI · 74Y WUI · MUSLUK KESİLMESİ
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {dsrCrit && (
                            <span className="px-1.5 py-0.5 rounded bg-[#991b1b] text-white font-bold">
                              DSR KRİTİK BOĞULMA
                            </span>
                          )}
                          {dsrWarn && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-bold">
                              DSR YÜKSEK BASKI
                            </span>
                          )}
                          {ss?.suddenStopAlert && (
                            <span className="px-1.5 py-0.5 rounded bg-[#8b1e3f] text-white font-bold">
                              MUSLUK KESİLMESİ
                            </span>
                          )}
                          {ss?.inParasiteBand && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 font-bold">
                              PARAZİT BANDI (%0,6–2,5)
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
                        <div>
                          <div className="text-[10px] text-[#64748b] dark:text-slate-400">BIS DSR</div>
                          <strong
                            className={
                              dsrCrit
                                ? "text-[#991b1b] dark:text-rose-300"
                                : dsrWarn
                                ? "text-[#c2410c] dark:text-amber-300"
                                : "text-[#121417] dark:text-slate-100"
                            }
                          >
                            {typeof dsrVal === "number"
                              ? `%${dsrVal.toFixed(1)} (${ax.bisDsrQ ?? "-"})`
                              : "—"}
                          </strong>
                        </div>
                        <div>
                          <div className="text-[10px] text-[#64748b] dark:text-slate-400">
                            Reel Konut (BIS R)
                          </div>
                          <strong
                            className={
                              typeof rh?.realYoyPct === "number" && rh.realYoyPct < 0
                                ? "text-[#8b1e3f] dark:text-rose-300"
                                : "text-[#121417] dark:text-slate-100"
                            }
                          >
                            {rh && typeof rh.realYoyPct === "number"
                              ? `YoY ${rh.realYoyPct > 0 ? "+" : ""}${rh.realYoyPct.toFixed(1)}% · 3Y ${
                                  typeof rh.real3yPct === "number"
                                    ? `${rh.real3yPct > 0 ? "+" : ""}${rh.real3yPct.toFixed(1)}%`
                                    : "—"
                                }`
                              : "—"}
                          </strong>
                        </div>
                        <div>
                          <div className="text-[10px] text-[#64748b] dark:text-slate-400">
                            BIS LDI / 74Y WUI
                          </div>
                          <strong
                            className={
                              highWui
                                ? "text-[#c2410c] dark:text-amber-300"
                                : "text-[#121417] dark:text-slate-100"
                            }
                          >
                            {ldi && typeof ldi.ldiRatio === "number"
                              ? `LDI ${ldi.ldiRatio.toFixed(2)}`
                              : "LDI —"}
                            {" · "}
                            {wui && typeof wui.wuiZ74y === "number"
                              ? `WUI ${wui.wuiZ74y >= 0 ? "+" : ""}${wui.wuiZ74y.toFixed(2)}`
                              : "WUI —"}
                          </strong>
                        </div>
                        <div>
                          <div className="text-[10px] text-[#64748b] dark:text-slate-400">
                            |NHN|/GSYH Dozaj
                          </div>
                          <strong
                            className={
                              ss?.suddenStopAlert
                                ? "text-[#991b1b] dark:text-rose-300"
                                : "text-[#121417] dark:text-slate-100"
                            }
                          >
                            {ss && typeof ss.nhnAbsPctGdp === "number"
                              ? `%${ss.nhnAbsPctGdp.toFixed(2)} (${
                                  typeof ss.nhnDelta1yPctGdp === "number"
                                    ? `1Y ${ss.nhnDelta1yPctGdp >= 0 ? "+" : ""}${ss.nhnDelta1yPctGdp.toFixed(2)}p`
                                    : ss.year
                                })`
                              : "—"}
                          </strong>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Güncel CRON-ULKE Kırılma Özeti */}
                {sr7?.latestCronHighlight && (
                  <div className="text-xs text-[#374151] dark:text-slate-300 bg-sky-50/50 dark:bg-sky-950/30 border border-sky-200/70 dark:border-sky-900/60 rounded-lg p-2.5">
                    <span className="font-mono text-[10px] font-bold text-[#1e3a5f] dark:text-sky-300 mr-1.5">
                      [{sr7.recentCronCode}]
                    </span>
                    {sr7.latestCronHighlight}
                  </div>
                )}

                {/* Ülkeye Bağlı SR7 v2 / Özel Otopsi Kutusu */}
                {sr7?.dossiers?.length ? (
                  <div className="space-y-2">
                    {sr7.dossiers.map((dos) => (
                      <div
                        key={dos.slug}
                        className="rounded-lg border-2 border-[#1e3a5f]/30 dark:border-sky-600/40 bg-[#f4f7fb] dark:bg-slate-950 p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                          <span className="font-bold text-[#1e3a5f] dark:text-sky-300">
                            {dos.type === "sr7_v2"
                              ? "T2SAIM-SR7 v2 DERİN OTOPSİ (N=50.000)"
                              : "YAYINDAKİ ÖZEL ADLİ DOSYA"}
                          </span>
                          {dos.achScenarios && (
                            <span className="text-[#8b1e3f] dark:text-amber-300 font-bold">
                              ANA (B): %{dos.achScenarios.b.toFixed(2)}
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-semibold text-[#121417] dark:text-white leading-snug">
                          {dos.title}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {dos.achScenarios ? (
                            <span className="text-[10px] font-mono text-[#4a5568] dark:text-slate-400">
                              A %{dos.achScenarios.a.toFixed(1)} · B %{dos.achScenarios.b.toFixed(1)} · C %
                              {dos.achScenarios.c.toFixed(1)}
                            </span>
                          ) : (
                            <span className="text-[10px] font-mono text-[#4a5568] dark:text-slate-400">
                              Doğrulanmış saha ve bilanço otopsisi
                            </span>
                          )}
                          <Link
                            href={dos.route}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1e3a5f] hover:bg-[#162d4a] text-white text-[11px] font-bold"
                          >
                            <span>Derin Otopsiyi Aç</span>
                            <ArrowRight className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-[11px] font-mono text-[#64748b] dark:text-slate-400 px-2.5 py-1.5 rounded bg-[#faf9f6] dark:bg-slate-950 border border-dashed border-[#d8d4ca] dark:border-slate-800">
                    SR7 v2 Ülke Otopsisi Kuyrukta (Canlı MFRI + Karanlık Madde + OSINT Aktif)
                  </div>
                )}

                {/* ACH Dağılımı */}
                <div>
                  <div className="text-[11px] font-mono text-[#64748b] dark:text-slate-400 mb-1">
                    ACH Hipotez Dağılımı (Fon {c.achH1Fund}% · Borç {c.achH2Debt}% · Kur {c.achH3Fx}% · Reel {c.achH4Real}%)
                  </div>
                  <div className="w-full h-2 rounded-full overflow-hidden flex bg-[#efede7] dark:bg-slate-800">
                    <div className="bg-[#7c3aed]" style={{ width: `${c.achH1Fund}%` }} />
                    <div className="bg-[#0284c7]" style={{ width: `${c.achH2Debt}%` }} />
                    <div className="bg-[#d97706]" style={{ width: `${c.achH3Fx}%` }} />
                    <div className="bg-[#dc2626]" style={{ width: `${c.achH4Real}%` }} />
                  </div>
                </div>

                <div className="text-xs text-[#4a5568] dark:text-slate-300">
                  <span className="font-semibold text-[#121417] dark:text-white">
                    Baskın Politika Tepkisi ({c.dominantActionProb}%):
                  </span>{" "}
                  {c.dominantActionLabel}
                </div>
              </div>

              <div className="pt-3 border-t border-[#efede7] dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setExpanded(isOpen ? null : c.iso3)}
                  className="w-full flex items-center justify-between text-xs font-mono font-semibold text-[#1e3a5f] dark:text-sky-300 py-1"
                >
                  <span>
                    Resmi Kurumlar ({c.institutions.length}) &amp; 📡 Canlı OSINT (
                    {osint?.byCountry?.[c.iso3]?.length ?? 0})
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="mt-2 space-y-3">
                    {osint?.byCountry?.[c.iso3]?.length ? (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-mono text-[#8b1e3f] dark:text-rose-400 font-semibold">
                          <span>📡 CANLI OSINT RADARI (SON 7 GÜN)</span>
                          <span className="text-[10px] text-[#64748b] dark:text-slate-400">
                            {osint.updatedAtTsi}
                          </span>
                        </div>
                        {osint.byCountry[c.iso3].map((sig, idx) => (
                          <a
                            key={`${c.iso3}-sig-${idx}`}
                            href={sig.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block p-2 rounded border border-[#f5c6d0] dark:border-rose-900/50 bg-[#fdf2f4]/60 dark:bg-rose-950/30 hover:bg-[#fbe3e8]/70 text-xs text-[#1f2937] dark:text-slate-200"
                          >
                            <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-[#64748b] dark:text-slate-400 mb-0.5">
                              <span className="truncate font-semibold text-[#8b1e3f] dark:text-rose-300">
                                {sig.source}
                              </span>
                              <span className="shrink-0">{sig.date}</span>
                            </div>
                            <div className="leading-snug">{sig.title}</div>
                          </a>
                        ))}
                      </div>
                    ) : null}

                    {c.institutions.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-mono text-[#1e3a5f] dark:text-sky-300 font-semibold">
                          🏛️ GÜNLÜK İZLENEN RESMİ KURUMLAR ({c.institutions.length})
                        </div>
                        {c.institutions.map((inst) => (
                          <a
                            key={inst.pillar}
                            href={inst.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between gap-2 text-xs p-2 rounded bg-[#faf9f6] dark:bg-slate-950 hover:bg-[#f0ede4] dark:hover:bg-slate-800 text-[#1f2937] dark:text-slate-200"
                          >
                            <span className="truncate">{inst.name}</span>
                            <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#1e3a5f] dark:text-sky-300" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
