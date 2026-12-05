import Link from "next/link";
import radarFeed from "../../../content/radar-feed/feed.json";

export const metadata = {
  title: "Canlı Sinyal Akışı — Günlük Stratejik İstihbarat",
  description:
    "Gölge filo, yaptırımlar, yüksek hacimli stablecoin akışları ve sınır ötesi AML/regülasyon sinyallerinin sürekli güncellenen açık kaynak akışı.",
};

interface RadarItem {
  id: string;
  publishedAt: string;
  category: string;
  title: string;
  summary: string;
  sources: string[];
}

export default function RadarAkisiPage() {
  const items: RadarItem[] = (radarFeed as { items: RadarItem[] }).items || [];
  const updatedAt = (radarFeed as { updatedAt: string }).updatedAt || "";

  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#e2dfd7] rounded-2xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <span className="text-[11px] font-mono uppercase tracking-widest px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
            📡 Canlı Açık Kaynak Sinyal Akışı
          </span>
          <span className="text-xs font-mono text-slate-500">
            Son Güncelleme: {updatedAt ? new Date(updatedAt).toLocaleString("tr-TR") : "—"} · {items.length} sinyal
          </span>
        </div>
        <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#1e3a5f]">
          Canlı Sinyal Akışı (Gölge Filo, Dijital Havala &amp; Regülasyon)
        </h1>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed max-w-3xl">
          Küresel deniz ticareti, yaptırım rejimleri, yüksek hacimli kripto/stablecoin hareketleri ve sınır ötesi mali denetim kurumlarından yakalanan doğrulanabilir açık kaynak gelişmeleri kronolojik akış halinde listelenir.
        </p>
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
