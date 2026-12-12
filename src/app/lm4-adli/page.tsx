import type { Metadata } from "next";
import { getLatestLm4Telemetry, getLatestRadar20 } from "@/lib/lm4";
import { Activity, ExternalLink, FileCheck2, Radio, ShieldAlert } from "lucide-react";
import JsonLd from "@/components/JsonLd";
import {
  buildBreadcrumbJsonLd,
  buildDatasetJsonLd,
  buildPageMetadata,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title:
    "LM-4 Adli Medya & Dezenformasyon Telemetrisi | Multilingual Media Forensics",
  description:
    "Çok dilli yerel medya 4 motorlu adli denetimi (Anlatı, Dağıtım, Etki, Meşrulaştırma), GDELT zaman serisi ve 105 kalıplı epistemik hijyen taraması. LM-4 multilingual media forensic telemetry.",
  path: "/lm4-adli",
  ogCategory: "LM-4 MEDIA FORENSICS",
  keywords: [
    "LM-4 Media Forensics",
    "GDELT Telemetry",
    "Multilingual Propaganda Detection",
    "Epistemic Hygiene",
    "Adli Medya Analizi",
  ],
});

export default function Lm4AdliPage() {
  const data = getLatestLm4Telemetry();
  const radar20 = getLatestRadar20();

  if (!data) {
    return (
      <div className="bg-white border border-[#e2dfd7] rounded-xl p-8 text-center">
        <h1 className="font-serif-editorial text-2xl font-bold text-[#1e3a5f]">
          LM-4 Adli Medya Telemetrisi Henüz Üretilmedi
        </h1>
        <p className="text-sm text-[#4a5568] mt-2">
          Günlük 07:00 TSİ çalıştırması sonrası canlı GDELT ve LM-4-LF (105 kalıp) verileri burada görünecektir.
        </p>
      </div>
    );
  }

  const maxTimelineVal = Math.max(
    1,
    ...data.gdelt_timeline_tail.map((t) => t.value)
  );
  const categories = Object.entries(data.lm4_lf_scan.hits_by_category).sort(
    (a, b) => b[1] - a[1]
  );

  return (
    <div className="space-y-8">
      <JsonLd
        data={buildDatasetJsonLd({
          name: "T2SAIM LM-4 Forensic Local Media Audit Telemetry",
          alternateName: "LM-4 Adli Medya Telemetrisi",
          description:
            "Daily SHA-256 verified multilingual media framing, GDELT volume timeline, and 105-pattern disinformation detection telemetry.",
          path: "/lm4-adli",
          keywords: ["LM-4", "GDELT", "Media Forensics", "Disinformation Audit"],
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Ana Sayfa", path: "/" },
          { name: "LM-4 Adli Medya", path: "/lm4-adli" },
        ])}
      />
      {/* Üst Özet & Daubert SHA-256 Mührü */}
      <section className="bg-white border border-[#e2dfd7] rounded-xl p-5 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#8b1e3f] font-bold">
            <Radio className="w-4 h-4" />
            <span>{data.protocol} · {data.date}</span>
          </div>
          {data.sha256 && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono bg-[#e6f4ea] text-[#137333] border border-[#ceead6] px-2.5 py-1 rounded">
              <FileCheck2 className="w-3.5 h-3.5" />
              SHA-256: {data.sha256.slice(0, 16)}…
            </span>
          )}
        </div>

        <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#121417]">
          Türkiye İçi Medya Manipülasyonu ve Adli Dilbilim (LM-4-LF) Radarı
        </h1>
        <p className="text-sm sm:text-base text-[#4a5568] leading-relaxed">
          <em>&ldquo;HOW NOT WHO&rdquo;</em> ilkesiyle niyet atfı yapmadan yalnızca
          gözlemlenebilir dilsel örüntüleri ({data.lm4_lf_scan.pattern_count} kanonik
          kalıp), ≤48 saatlik koordineli başlık yayılımını (D-08) ve GDELT 2.0
          dikkat kilidi Z-skorunu deterministik olarak ölçer.
        </p>

        {/* 4 Temel Metrik Kartı */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-lg border border-[#e2dfd7] bg-[#faf9f6] p-4">
            <div className="text-[11px] font-mono text-[#64748b]">GDELT Z-SKORU</div>
            <div className="font-mono text-2xl font-bold text-[#1e3a5f] mt-1">
              {data.gdelt_attention_lock.z_score}
            </div>
            <div className="text-[11px] font-mono mt-1 text-[#8b1e3f]">
              {data.gdelt_attention_lock.attention_lock
                ? "DİKKAT KİLİDİ AKTİF (Z≥1.96)"
                : "Normal Bant (<1.96)"}
            </div>
          </div>

          <div className="rounded-lg border border-[#e2dfd7] bg-[#faf9f6] p-4">
            <div className="text-[11px] font-mono text-[#64748b]">D-08 KOPYA KÜME</div>
            <div className="font-mono text-2xl font-bold text-[#8b1e3f] mt-1">
              {data.d08_coordinated_clusters.length}
            </div>
            <div className="text-[11px] text-[#4a5568] mt-1">
              ≥2 mecrada eşzamanlı başlık
            </div>
          </div>

          <div className="rounded-lg border border-[#e2dfd7] bg-[#faf9f6] p-4">
            <div className="text-[11px] font-mono text-[#64748b]">LM-4 KALIP İSABETİ</div>
            <div className="font-mono text-2xl font-bold text-[#121417] mt-1">
              {data.lm4_lf_scan.total_pattern_hits}
            </div>
            <div className="text-[11px] text-[#4a5568] mt-1">
              {data.lm4_lf_scan.total_articles_scanned} makalede ({data.lm4_lf_scan.pattern_count} kalıp)
            </div>
          </div>

          <div className="rounded-lg border border-[#e2dfd7] bg-[#faf9f6] p-4">
            <div className="text-[11px] font-mono text-[#64748b]">AĞIRLIKLI RİSK SKORU</div>
            <div className="font-mono text-2xl font-bold text-[#2d6a4f] mt-1">
              {data.lm4_lf_scan.weighted_manipulation_score}
            </div>
            <div className="text-[11px] text-[#4a5568] mt-1">
              {data.lm4_lf_scan.lexicons_loaded.join(", ")}
            </div>
          </div>
        </div>
      </section>

      {/* 20 Kriterli Günlük Yapay Gündem & Medya Çerçeveleme Radarı (Dinamik GCP Otomasyonu) */}
      {radar20 ? (
        <section className="bg-white border border-[#e2dfd7] border-l-4 border-l-[#8b1e3f] rounded-xl p-5 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-mono text-[#8b1e3f] font-bold">
                <ShieldAlert className="w-4 h-4" />
                <span>OTOMATİK GÜNLÜK MEDYA RADARI · {radar20.cutoff_tr}</span>
              </div>
              <h2 className="font-serif-editorial text-xl sm:text-2xl font-bold text-[#121417] mt-1">
                20 Kriterli Gündem İkamesi Puanlama Raporu ({radar20.total_score} / 100)
              </h2>
              <p className="text-xs sm:text-sm font-medium text-[#1e3a5f] mt-1">
                Odak Ekseni: {radar20.focus_axis}
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#fdf2f4] border border-[#f5c2c7] text-[#8b1e3f] font-mono text-xs font-bold">
              {radar20.alert_level}
            </span>
          </div>

          <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
            {radar20.bluf}
          </p>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-lg border border-[#e2dfd7] bg-[#faf9f6] p-3.5">
              <div className="text-[11px] font-mono text-[#64748b]">TOPLAM SKOR</div>
              <div className="font-mono text-2xl font-bold text-[#8b1e3f] mt-1">
                {radar20.total_score} / 100
              </div>
              <div className="text-[11px] text-[#4a5568] mt-1 line-clamp-2">{radar20.band_label}</div>
            </div>
            <div className="rounded-lg border border-[#e2dfd7] bg-[#faf9f6] p-3.5">
              <div className="text-[11px] font-mono text-[#64748b]">BİLİŞSEL KUTUPLAŞMA</div>
              <div className="font-mono text-2xl font-bold text-[#b45309] mt-1">
                {radar20.cognitive_load.toFixed(2)}
              </div>
              <div className="text-[11px] text-[#4a5568] mt-1">Sistem-2 baskılama yükü (0–1)</div>
            </div>
            <div className="rounded-lg border border-[#e2dfd7] bg-[#faf9f6] p-3.5">
              <div className="text-[11px] font-mono text-[#64748b]">ORGANİK TEPKİ (H1)</div>
              <div className="font-mono text-2xl font-bold text-[#1e3a5f] mt-1">
                {radar20.organic_h1_score} / 100
              </div>
              <div className="text-[11px] text-[#4a5568] mt-1 line-clamp-2">{radar20.stronger_hypotheses}</div>
            </div>
            <div className="rounded-lg border border-[#e2dfd7] bg-[#faf9f6] p-3.5">
              <div className="text-[11px] font-mono text-[#64748b]">GERİLİM NOTU</div>
              <div className="text-xs text-[#121417] font-semibold mt-1 leading-snug">
                {radar20.alert_note}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto border border-[#e2dfd7] rounded-lg">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#1e3a5f] text-white">
                  <th className="p-2.5 font-semibold">#</th>
                  <th className="p-2.5 font-semibold">Kategori</th>
                  <th className="p-2.5 font-semibold">Son 24 Saat Gözlemi</th>
                  <th className="p-2.5 font-semibold text-center">Puan</th>
                </tr>
              </thead>
              <tbody>
                {radar20.items.map((item) => (
                  <tr key={item.id} className="border-t border-[#e2dfd7] hover:bg-[#faf9f6]">
                    <td className="p-2.5 font-mono text-[#64748b]">{item.id}</td>
                    <td className="p-2.5 font-semibold text-[#121417] whitespace-nowrap">{item.category}</td>
                    <td className="p-2.5 text-[#374151]">{item.evidence}</td>
                    <td className="p-2.5 text-center font-mono font-bold">
                      <span
                        className={
                          item.score >= 4
                            ? "px-2 py-0.5 rounded-full bg-[#fdf2f4] text-[#8b1e3f]"
                            : item.score === 3
                            ? "px-2 py-0.5 rounded-full bg-[#fef3c7] text-[#b45309]"
                            : "px-2 py-0.5 rounded-full bg-[#dcfce7] text-[#166534]"
                        }
                      >
                        {item.score}/5
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {radar20.entman?.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-serif-editorial text-lg font-bold text-[#1e3a5f]">
                Entman 4-Boyutlu Medya Çerçeveleme Matrisi
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {radar20.entman.map((e, i) => (
                  <div key={i} className="rounded-lg border border-[#e2dfd7] bg-[#faf9f6] p-4 space-y-1.5 text-xs sm:text-sm">
                    <div className="font-bold text-[#1e3a5f]">{e.cluster}</div>
                    <div><strong>Sorun Tanımı:</strong> {e.problem}</div>
                    <div><strong>Sorumlu Atfı:</strong> {e.attribution}</div>
                    <div><strong>Çözüm &amp; Kör Nokta:</strong> {e.solution_and_blindspot}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {radar20.sources?.length > 0 && (
            <div className="pt-3 border-t border-[#efede7] space-y-1.5">
              <div className="text-xs font-mono font-bold text-[#64748b]">DOĞRULANMIŞ AÇIK KAYNAK REFERANSLAR</div>
              <ul className="space-y-1 text-xs">
                {radar20.sources.map((src, i) => (
                  <li key={i}>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#1e3a5f] hover:underline inline-flex items-center gap-1"
                    >
                      <span>[{i + 1}] {src.publisher} — {src.title}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      ) : (
        <section className="bg-white border border-[#e2dfd7] border-l-4 border-l-[#8b1e3f] rounded-xl p-5 sm:p-7 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-mono text-[#8b1e3f] font-bold">
                <ShieldAlert className="w-4 h-4" />
                <span>GÜNLÜK MEDYA &amp; SÖYLEM RADARI · 04.12.2026</span>
              </div>
              <h2 className="font-serif-editorial text-xl sm:text-2xl font-bold text-[#121417] mt-1">
                20 Kriterli Yapay Gündem Yaratma Puanlama Raporu (68 / 100)
              </h2>
            </div>
            <a
              href="/special/yapay-gundem-medya-radari-2026-12-04.html"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1e3a5f] text-white text-xs font-semibold hover:bg-[#162c48] transition-colors"
            >
              <span>Tam Ekran Aç (Mobil / Light-Dark)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
          <div className="w-full rounded-lg overflow-hidden border border-[#e2dfd7] bg-[#faf9f6]">
            <iframe
              src="/special/yapay-gundem-medya-radari-2026-12-04.html"
              title="20 Kriterli Medya ve Sosyal Medya Gündem Radarı (04.12.2026)"
              className="w-full h-[780px] border-0"
            />
          </div>
        </section>
      )}

      {/* GDELT 7 Günlük Medya Yoğunluk Grafiği */}
      {data.gdelt_timeline_tail.length > 0 && (
        <section className="bg-white border border-[#e2dfd7] rounded-xl p-5 sm:p-7 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#1e3a5f] font-bold mb-4">
            <Activity className="w-4 h-4" />
            GDELT 2.0 Son Ölçüm Penceresi Medya Yoğunluğu (Ham Hacim)
          </div>
          <div className="flex items-end gap-1.5 h-36 border-b border-[#e2dfd7] pb-2 overflow-x-auto">
            {data.gdelt_timeline_tail.map((pt, i) => {
              const hPct = Math.max(4, Math.round((pt.value / maxTimelineVal) * 100));
              return (
                <div
                  key={i}
                  className="flex-1 min-w-[10px] flex flex-col items-center justify-end h-full group"
                  title={`${pt.date}: ${pt.value}`}
                >
                  <div
                    className="w-full rounded-t bg-[#1e3a5f] group-hover:bg-[#8b1e3f] transition-colors"
                    style={{ height: `${hPct}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[10px] font-mono text-[#64748b] mt-2">
            <span>{data.gdelt_timeline_tail[0]?.date}</span>
            <span>Ortalama: {data.gdelt_attention_lock.mean} · Std: {data.gdelt_attention_lock.std}</span>
            <span>{data.gdelt_timeline_tail[data.gdelt_timeline_tail.length - 1]?.date}</span>
          </div>
        </section>
      )}

      {/* D-08 Koordineli / Copy-Paste Kümeleri */}
      <section className="bg-white border border-[#e2dfd7] rounded-xl p-5 sm:p-7 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#8b1e3f] font-bold">
          <ShieldAlert className="w-4 h-4" />
          Motor 1 (D-08): ≤48 Saat İçinde Çoklu Mecrada Eşzamanlı Başlık Kümeleri
        </div>

        {data.d08_coordinated_clusters.length === 0 ? (
          <p className="text-sm text-[#4a5568]">
            Son 48 saatlik taramada ≥2 bağımsız alan adında eşzamanlı kopya başlık kümesi tespit edilmedi.
          </p>
        ) : (
          <div className="space-y-3">
            {data.d08_coordinated_clusters.map((cl, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-[#e2dfd7] bg-[#faf9f6] p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-[#121417]">
                    {cl.anchor_title}
                  </span>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-[#8b1e3f] text-white">
                    {cl.domain_count} Mecra
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {cl.domains.map((d) => (
                    <span
                      key={d}
                      className="text-[11px] font-mono px-2 py-0.5 rounded bg-white border border-[#e2dfd7] text-[#1e3a5f]"
                    >
                      {d}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* LM-4 Kategori Dağılımı ve Eşleşen Örnekler */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#e2dfd7] rounded-xl p-5 sm:p-6 shadow-sm space-y-4">
          <h2 className="font-serif-editorial text-lg font-bold text-[#1e3a5f]">
            LM-4-LF Kalıp Kategorileri Dağılımı
          </h2>
          {categories.length === 0 ? (
            <p className="text-xs text-[#64748b]">
              Son taramada kategori eşleşmesi kaydedilmedi.
            </p>
          ) : (
            <div className="space-y-2.5">
              {categories.map(([cat, cnt]) => (
                <div key={cat} className="flex items-center justify-between text-xs border-b border-[#efede7] pb-2">
                  <span className="text-[#1f2937] font-medium">{cat}</span>
                  <span className="font-mono font-bold text-[#8b1e3f]">{cnt}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#e2dfd7] rounded-xl p-5 sm:p-6 shadow-sm space-y-4">
          <h2 className="font-serif-editorial text-lg font-bold text-[#1e3a5f]">
            Diplomatik Sismograf &amp; Dış Basın Akışı (Son 48s)
          </h2>
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {data.diplomatic_seismograph.slice(0, 6).map((item, i) => (
              <a
                key={i}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start justify-between gap-2 text-xs p-2.5 rounded bg-[#faf9f6] hover:bg-[#f0ede4] border border-[#efede7]"
              >
                <div>
                  <div className="font-semibold text-[#121417]">{item.title}</div>
                  <div className="text-[10px] font-mono text-[#64748b] mt-0.5">
                    {item.domain} · {item.seendate}
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#1e3a5f] mt-0.5" />
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
