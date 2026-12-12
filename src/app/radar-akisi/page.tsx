import type { Metadata } from "next";
import Link from "next/link";
import radarFeed from "../../../content/radar-feed/feed.json";
import JsonLd from "@/components/JsonLd";
import {
  buildBreadcrumbJsonLd,
  buildDatasetJsonLd,
  buildPageMetadata,
} from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Canlı Sinyal Akışı | Live Multi-Layer OSINT Signal Stream",
  description:
    "Gölge filo, yaptırımlar, yüksek hacimli stablecoin akışları ve sınır ötesi AML/regülasyon sinyallerinin sürekli güncellenen açık kaynak akışı. Live multi-layer convergence feed.",
  path: "/radar-akisi",
  ogCategory: "CANLI SİNYAL AKIŞI",
  keywords: [
    "Dark Fleet Monitor",
    "Stablecoin Illicit Flows",
    "AML Alerts",
    "Open Source Signal Feed",
  ],
});

interface RadarItem {
  id: string;
  publishedAt: string;
  category: string;
  title: string;
  summary: string;
  sources: string[];
  corridors?: string[];
  isNew?: boolean;
  layerCount?: number;
}

interface CorridorConvergence {
  corridor: string;
  signalCount: number;
  independentLayers: number;
  layers: string[];
}

interface FusionMeta {
  totalScanned?: number;
  uniqueSignals?: number;
  publishedItems?: number;
  newSinceLastRun?: number;
  activeSources?: number;
  totalSources?: number;
  openskyAircraft?: number | null;
  openskyDelta?: number | null;
  corridorConvergence?: CorridorConvergence[];
}

interface RadarFeedPayload {
  updatedAt?: string;
  updatedAtTsi?: string;
  scheduleTsi?: string;
  fusionMeta?: FusionMeta;
  items: RadarItem[];
}

export default function RadarAkisiPage() {
  const payload = radarFeed as RadarFeedPayload;
  const items: RadarItem[] = payload.items || [];
  const updatedAt = payload.updatedAt || "";
  const meta = payload.fusionMeta;

  return (
    <div className="space-y-6">
      <JsonLd
        data={buildDatasetJsonLd({
          name: "T2SAIM Live Multi-Layer OSINT Signal Stream",
          alternateName: "Canlı Çok Katmanlı Sinyal Akışı",
          description:
            "Continuously updated open-source feed tracking shadow tankers, sanctions designations, stablecoin surges, and AML regulatory alerts.",
          path: "/radar-akisi",
          keywords: ["OSINT", "Shadow Fleet", "Sanctions", "AML", "Stablecoin"],
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Ana Sayfa", path: "/" },
          { name: "Canlı Akış", path: "/radar-akisi" },
        ])}
      />
      <section className="bg-white border border-[#e2dfd7] rounded-2xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <span className="text-[11px] font-mono uppercase tracking-widest px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
            📡 Çok Katmanlı Canlı Sinyal Akışı
          </span>
          <span className="text-xs font-mono text-slate-500">
            Son Güncelleme: {payload.updatedAtTsi || (updatedAt ? new Date(updatedAt).toLocaleString("tr-TR") : "—")} · {items.length} sinyal
          </span>
        </div>
        <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#1e3a5f]">
          Canlı Sinyal Akışı (Yaptırım, Koridor, Makro &amp; Hava Trafiği)
        </h1>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed max-w-3xl">
          Küresel deniz ve hava koridorları, uluslararası yaptırım rejimleri, resmi makroekonomik API akışları ve sınır ötesi mali denetim kurumlarından paralel toplanan doğrulanabilir açık kaynak gelişmeleri kronolojik ve koridor bazlı yakınsama özetiyle sunulur.
        </p>

        {meta && (
          <div className="mt-5 pt-4 border-t border-[#f1eee6] space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-[#f9f8f4] border border-[#e2dfd7] p-3">
                <div className="text-[11px] font-mono text-slate-500 uppercase">Aktif Kaynak</div>
                <div className="text-lg font-bold font-mono text-[#1e3a5f]">
                  {meta.activeSources ?? "—"}/{meta.totalSources ?? "—"}
                </div>
              </div>
              <div className="rounded-xl bg-[#f9f8f4] border border-[#e2dfd7] p-3">
                <div className="text-[11px] font-mono text-slate-500 uppercase">Taranan / Tekil</div>
                <div className="text-lg font-bold font-mono text-[#1e3a5f]">
                  {meta.totalScanned ?? "—"} / {meta.uniqueSignals ?? items.length}
                </div>
              </div>
              <div className="rounded-xl bg-[#f9f8f4] border border-[#e2dfd7] p-3">
                <div className="text-[11px] font-mono text-slate-500 uppercase">Doğu Akdeniz ADS-B</div>
                <div className="text-lg font-bold font-mono text-[#1e3a5f]">
                  {meta.openskyAircraft != null ? `${meta.openskyAircraft} uçak` : "—"}
                  {meta.openskyDelta != null && (
                    <span className="ml-1.5 text-xs text-slate-500">
                      ({meta.openskyDelta >= 0 ? `+${meta.openskyDelta}` : meta.openskyDelta})
                    </span>
                  )}
                </div>
              </div>
              <div className="rounded-xl bg-[#f9f8f4] border border-[#e2dfd7] p-3">
                <div className="text-[11px] font-mono text-slate-500 uppercase">Tarama Takvimi</div>
                <div className="text-xs font-mono font-semibold text-emerald-800 mt-1">
                  {payload.scheduleTsi || "Günlük Otomatik"}
                </div>
              </div>
            </div>

            {meta.corridorConvergence && meta.corridorConvergence.length > 0 && (
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-2">
                  Stratejik Koridor Yakınsama Yoğunluğu (Bağımsız Katman × Gerçek Sinyal)
                </div>
                <div className="flex flex-wrap gap-2">
                  {meta.corridorConvergence.map((c) => (
                    <span
                      key={c.corridor}
                      className="inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg bg-[#f3f1eb] text-[#1e3a5f] border border-[#e2dfd7]"
                    >
                      <span className="font-semibold">{c.corridor}</span>
                      <span className="text-slate-500">·</span>
                      <span className="text-emerald-800 font-semibold">{c.independentLayers} katman</span>
                      <span className="text-slate-500">({c.signalCount})</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      <div className="space-y-4">
        {items.map((item) => (
          <article
            key={item.id}
            className="bg-white border border-[#e2dfd7] rounded-2xl p-5 sm:p-6 shadow-xs hover:border-[#cbd5e1] transition-colors"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded bg-[#f3f1eb] text-[#1e3a5f] border border-[#e2dfd7]">
                {item.category}
              </span>
              <time className="text-xs font-mono text-slate-500">
                {new Date(item.publishedAt).toLocaleString("tr-TR")}
              </time>
            </div>

            <h2 className="font-serif-editorial text-lg sm:text-xl font-bold text-slate-900 mb-2">
              {item.title}
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {item.summary}
            </p>

            {item.sources && item.sources.length > 0 && (
              <div className="mt-4 pt-3 border-t border-[#f1eee6] flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-mono uppercase text-slate-500">Kaynaklar:</span>
                {item.sources.map((url) => {
                  let host = url;
                  try {
                    host = new URL(url).hostname.replace(/^www\./, "");
                  } catch {}
                  return (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-mono px-2.5 py-1 rounded-md bg-amber-50 hover:bg-amber-100 text-[#1e3a5f] border border-amber-200 transition-colors"
                    >
                      ↗ {host}
                    </a>
                  );
                })}
              </div>
            )}
          </article>
        ))}
      </div>

      <div className="text-center pt-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold px-4 py-2 rounded-lg bg-[#f3f1eb] hover:bg-[#e7e4dc] text-[#1e3a5f]"
        >
          ← Günlük Brifinge Dön
        </Link>
      </div>
    </div>
  );
}
