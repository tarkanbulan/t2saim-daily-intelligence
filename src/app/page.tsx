import type { Metadata } from "next";
import Link from "next/link";
import { getAllReports } from "@/lib/reports";
import { getEws23Countries, getEwsLiveOsint } from "@/lib/ews";
import { getPublishedSpecialTopics } from "@/lib/specials";
import { getChokepointRadarData } from "@/lib/chokepoints";
import { getConflictRadarData } from "@/lib/conflicts";
import { getInterdictionRadarData } from "@/lib/interdiction";
import { buildOgImageUrl } from "@/lib/og";
import JsonLd from "@/components/JsonLd";
import { buildPageMetadata, SITE_URL } from "@/lib/seo";
import WhatsappStatusCard from "@/components/WhatsappStatusCard";
import SpecialWhatsappShareBar from "@/components/SpecialWhatsappShareBar";
import {
  ArchitectureSchema,
  PrioritySignalChart,
  ScenarioDonutChart,
} from "@/components/ReportVisuals";
import { ArrowRight, Calendar, FileSearch, Globe2, ShieldAlert } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title:
    "T2SAIM Günlük Stratejik İstihbarat Brifingi | OSINT, 28 Boğaz & 23 Ülke EWS",
  description:
    "Günlük açık kaynak stratejik istihbarat (OSINT), Hürmüz dahil 28 deniz boğazı AIS radarı, 8 cephe çatışma haritası, OFAC/FinCEN yaptırım radarı, 23 ülke MFRI_23C takvimi ve adli finans dosyaları. Non-profit global OSINT platform.",
  path: "/",
  enPath: "/en",
  ogCategory: "T2SAIM GÜNLÜK BRİFİNG",
});

export default function HomePage() {
  const reports = getAllReports();
  const latest = reports[0];
  const ewsCountries = getEws23Countries();
  const ewsOsint = getEwsLiveOsint();
  const chokepoints = getChokepointRadarData();
  const conflicts = getConflictRadarData();
  const interdiction = getInterdictionRadarData();
  const hormuz = chokepoints?.chokepoints.find((c) => c.nameEn === "Strait of Hormuz");
  const brent = chokepoints?.energyFx?.quotes.find((q) => q.symbol === "BZ=F")?.price ?? null;
  const usdTry = chokepoints?.energyFx?.usdTry ?? null;
  const topRisk = ewsCountries.slice(0, 4);
  const publishedSpecials = getPublishedSpecialTopics();
  const featuredSpecial = publishedSpecials[0];
  const otherSpecials = publishedSpecials
    .filter((s) => s.slug !== featuredSpecial?.slug)
    .slice(0, 4);

  if (!latest) {
    return (
      <div className="bg-white border border-[#e2dfd7] rounded-xl p-10 text-center">
        <h1 className="font-serif-editorial text-2xl font-bold text-[#1e3a5f]">
          Henüz yayımlanmış rapor bulunmuyor
        </h1>
      </div>
    );
  }

  return (
    <div className="space-y-8 sm:space-y-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "T2SAIM Günlük Stratejik İstihbarat Ana Sayfası",
          url: `${SITE_URL}/`,
          inLanguage: ["tr-TR", "en-US"],
          isPartOf: { "@id": `${SITE_URL}/#website` },
          publisher: { "@id": `${SITE_URL}/#organization` },
        }}
      />
      {/* Tek Bakışta Canlı Komuta Telemetri Şeridi */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Link
          href="/bogaz-radari"
          className="group rounded-xl border border-[#7dd3fc] bg-[#f0f9ff] hover:bg-[#e0f2fe] p-3.5 transition-colors"
        >
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#075985] font-semibold">
            🌊 BOĞAZ KRİZ RADARI (AIS)
          </div>
          <div className="text-lg sm:text-xl font-bold text-[#0c4a6e] mt-1">
            {hormuz
              ? `Hürmüz ${hormuz.pctChange7v90 > 0 ? "+" : ""}${hormuz.pctChange7v90}%`
              : `${chokepoints?.summary.criticalStress ?? 0} Kritik Boğaz`}
          </div>
          <div className="text-[11px] font-mono text-[#0369a1] mt-0.5">
            {chokepoints?.summary.criticalStress ?? 0} kritik · {chokepoints?.summary.totalChokepoints ?? 0} boğaz ↗
          </div>
        </Link>

        <Link
          href="/catisma-haritasi"
          className="group rounded-xl border border-[#fca5a5] bg-[#fef2f2] hover:bg-[#fee2e2] p-3.5 transition-colors"
        >
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#991b1b] font-semibold">
            🔥 ÇATIŞMA &amp; SAVAŞ HARİTASI
          </div>
          <div className="text-lg sm:text-xl font-bold text-[#7f1d1d] mt-1">
            {conflicts?.summary.activeConflict ?? 0} Aktif · {conflicts?.summary.escalation ?? 0} Gerilim
          </div>
          <div className="text-[11px] font-mono text-[#b91c1c] mt-0.5">
            {conflicts?.summary.theatersCovered ?? 8} cephe · {conflicts?.summary.totalEvents ?? 0} olay ↗
          </div>
        </Link>

        <Link
          href="/yaptirim-radari"
          className="group rounded-xl border border-[#fcd34d] bg-[#fffbeb] hover:bg-[#fef3c7] p-3.5 transition-colors"
        >
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#92400e] font-semibold">
            ⚖️ YAPTIRIM &amp; 🇹🇷 HUKUK
          </div>
          <div className="text-lg sm:text-xl font-bold text-[#78350f] mt-1">
            {interdiction?.alerts.length ?? 0} Doğrulanmış Kayıt
          </div>
          <div className="text-[11px] font-mono text-[#b45309] mt-0.5">
            OFAC · FinCEN · Tahkim · Halkbank ↗
          </div>
        </Link>

        <Link
          href="/ews-takvim"
          className="group rounded-xl border border-[#cbd5e1] bg-[#f8fafc] hover:bg-[#f1f5f9] p-3.5 transition-colors"
        >
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#1e3a5f] font-semibold">
            📡 23 ÜLKE EWS OSINT
          </div>
          <div className="text-lg sm:text-xl font-bold text-[#0f172a] mt-1">
            {ewsOsint?.totalSignals ?? 0} Canlı Sinyal
          </div>
          <div className="text-[11px] font-mono text-[#475569] mt-0.5">
            {ewsOsint?.countriesWithSignals ?? 0}/23 ülke · 138 kurum ↗
          </div>
        </Link>
      </section>

      {/* ÖNE ÇIKAN İKİLİ ÖZEL DOSYA PENCERESİ: NARKO-KRİPTO & AML ALTCOİN */}
      <section className="relative overflow-hidden rounded-2xl border border-[#1e3a5f]/30 bg-gradient-to-br from-[#0f1d33] via-[#162944] to-[#1e3a5f] text-white p-5 sm:p-8 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-widest px-2.5 py-1 rounded-full bg-amber-400 text-[#0f1d33] font-bold">
              ★ YENİ YAYIN · ÖNE ÇIKAN VERİ PENCERESİ
            </span>
            <span className="text-[11px] font-mono text-sky-200/90">
              İkili Adli Finans &amp; Kripto Akışı İncelemesi
            </span>
          </div>
          <Link
            href="/radar-akisi"
            className="text-[11px] font-mono text-amber-300 hover:text-amber-200 underline underline-offset-4"
          >
            Canlı Dijital Havala Sinyal Akışı ↗
          </Link>
        </div>

        <h2 className="font-serif-editorial text-xl sm:text-3xl font-bold text-white leading-snug">
          Narkotik Suç Gelirleri, TRC-20 USDT Köprüsü &amp; Kripto Aklama Mimarisi
        </h2>
        <p className="text-xs sm:text-sm text-slate-200/90 mt-2 max-w-3xl leading-relaxed">
          Yasa dışı gelirlerin kayıt dışı döviz/NHN kanalları, düşük maliyetli mikro-işlem ağları, stabilcoinler ve sahte borsa hacimleri üzerinden nasıl aklandığını gösteren iki yeni etkileşimli araştırma dosyası yayında.
        </p>

        {/* Çarpıcı Doğrulanmış Veri Şeridi */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
          <div className="rounded-xl bg-white/10 border border-white/15 p-3.5 backdrop-blur-xs">
            <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
              2025 Küresel Kriminal Hacim
            </div>
            <div className="text-xl sm:text-2xl font-bold font-mono text-white mt-1">
              $154+ Mr
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5">
              Stabilcoin (USDT) payı: <strong className="text-amber-200">%84</strong>
            </div>
          </div>

          <div className="rounded-xl bg-white/10 border border-white/15 p-3.5 backdrop-blur-xs">
            <div className="text-[10px] font-mono uppercase tracking-wider text-rose-300">
              Merkezi Borsa Sahte Hacim
            </div>
            <div className="text-xl sm:text-2xl font-bold font-mono text-white mt-1">
              &gt;%70
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5">
              Benford Yasası &amp; Wash Trading sapması
            </div>
          </div>

          <div className="rounded-xl bg-white/10 border border-white/15 p-3.5 backdrop-blur-xs">
            <div className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
              TCMB NHN Zirvesi (2022)
            </div>
            <div className="text-xl sm:text-2xl font-bold font-mono text-white mt-1">
              $25,41 Mr
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5">
              Makro kayıt dışı giriş anomalisi kesiti
            </div>
          </div>

          <div className="rounded-xl bg-white/10 border border-white/15 p-3.5 backdrop-blur-xs">
            <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
              Narko-Lojistik &amp; Eşik
            </div>
            <div className="text-xl sm:text-2xl font-bold font-mono text-white mt-1">
              11,6 Mr €
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5">
              AB kokain pazarı · MASAK eşiği 15.000 TL+
            </div>
          </div>
        </div>

        {/* İki Etkileşimli Dosya Kartı */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
          <Link
            href="/ozel-konular/turkiye-narkotik-kripto-akisi"
            className="group rounded-xl bg-white text-slate-900 p-4 sm:p-5 border border-white/20 hover:border-amber-400 transition-all shadow-xs flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#8b1e3f] font-semibold">
                <span>DOSYA 1 · NARKO-KRİPTO PORTALI</span>
                <span className="text-slate-500">Etkileşimli Simülatör</span>
              </div>
              <h3 className="font-serif-editorial text-lg font-bold text-[#1e3a5f] mt-1.5 group-hover:text-[#8b1e3f] transition-colors">
                Türkiye Narkotik Suç Gelirleri &amp; Kripto Akışı Analizi
              </h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                TCMB Net Hata Noksan serisi, yıllık 19 ton TR eroin koridoru, 2.000 TL altı mikro-işlem coin matrisi (USDT/TRX/XLM/DOGE) ve ekonometrik risk simülatörü.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1e3a5f] group-hover:text-[#8b1e3f]">
              İnteraktif Portalı Aç <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </Link>

          <Link
            href="/ozel-konular/kripto-varliklarda-kara-para-altcoin"
            className="group rounded-xl bg-white text-slate-900 p-4 sm:p-5 border border-white/20 hover:border-amber-400 transition-all shadow-xs flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#8b1e3f] font-semibold">
                <span>DOSYA 2 · AML &amp; ALTCOİN TEZİ</span>
                <span className="text-slate-500">Benford &amp; MASAK Akışı</span>
              </div>
              <h3 className="font-serif-editorial text-lg font-bold text-[#1e3a5f] mt-1.5 group-hover:text-[#8b1e3f] transition-colors">
                Kripto Varlıklarda Kara Para Aklama ve Altcoin Ekosistemi
              </h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Neden suç gelirlerinin %84&apos;ü stabilcoinlere akar? Banka → EPK → Yerel CEX → TRC-20 USDT yasa dışı bahis zinciri, Benford Yasası testi ve Birim Yanılsaması simülatörü.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1e3a5f] group-hover:text-[#8b1e3f]">
              İnteraktif Platformu Aç <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </Link>
        </div>
      </section>

      {/* WhatsApp Durum 9:16 Kartı & Paylaşım Çubuğu */}
      <WhatsappStatusCard
        dateLabel={latest.date || "04.12.2026"}
        hormuzPct={hormuz?.pctChange7v90 ?? null}
        criticalChokepoints={chokepoints?.summary.criticalStress ?? 0}
        brentPrice={brent}
        usdTry={usdTry}
        activeConflicts={conflicts?.summary.activeConflict ?? 0}
        escalationCount={conflicts?.summary.escalation ?? 0}
        interdictionCount={interdiction?.alerts.length ?? 0}
        ewsSignals={ewsOsint?.totalSignals ?? 0}
      />

      {/* Manşet - Son Rapor */}
      <section className="bg-white border border-[#e2dfd7] rounded-xl p-5 sm:p-10 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-[#8b1e3f]">
            <span className="px-2.5 py-0.5 rounded bg-[#8b1e3f] text-white font-semibold">
              SON BÜLTEN
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#4a5568]">
              <Calendar className="w-3.5 h-3.5" />
              {latest.cutoff}
            </span>
          </div>

          <SpecialWhatsappShareBar
            title={latest.headline || latest.title}
            summary={latest.blufPreview}
            publishDate={latest.date || latest.cutoff}
            route={`/rapor/${latest.slug}`}
            slug={latest.slug}
          />
        </div>

        <Link
          href={`/rapor/${latest.slug}`}
          className="block rounded-xl overflow-hidden border border-[#e2dfd7]"
        >
          <img
            src={buildOgImageUrl({
              title: latest.headline || latest.title,
              summary: latest.blufPreview,
              date: latest.date || latest.cutoff,
              category: "SON BÜLTEN",
            })}
            alt={latest.headline || latest.title}
            className="w-full aspect-[1200/630] max-h-[340px] object-cover"
            loading="lazy"
          />
        </Link>

        <h1 className="font-serif-editorial text-2xl sm:text-4xl font-bold text-[#121417] leading-tight">
          {latest.headline || latest.title}
        </h1>

        <p className="text-base sm:text-lg text-[#374151] leading-relaxed">
          {latest.blufPreview}
        </p>

        {/* Grafikler: Senaryo Donut + P1/P2 Önem Eşiği */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <ScenarioDonutChart scenarios={latest.scenarios} />
          <PrioritySignalChart signals={latest.signals} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#efede7]">
          <div className="flex items-center gap-2 text-xs text-[#64748b]">
            <ShieldAlert className="w-4 h-4 text-[#1e3a5f] shrink-0" />
            <span>
              Kısaltma açıklamaları (hover/dokunmatik) · Tıklanabilir kaynakça
            </span>
          </div>
          <Link
            href={`/rapor/${latest.slug}`}
            className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#1e3a5f] text-white text-sm font-semibold hover:bg-[#162c48] transition-colors"
          >
            Tam Raporu Oku
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Günün Özel Haberi & Özel Dosyalar */}
      {featuredSpecial && (
        <section className="bg-white border border-[#e2dfd7] border-l-4 border-l-[#8b1e3f] rounded-xl p-5 sm:p-8 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-[#8b1e3f]">
              <span className="px-2.5 py-0.5 rounded bg-[#8b1e3f] text-white font-semibold">
                GÜNÜN ÖZEL HABERİ
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#4a5568]">
                <Calendar className="w-3.5 h-3.5" />
                {featuredSpecial.publishDate}
              </span>
            </div>
            <SpecialWhatsappShareBar
              title={featuredSpecial.title}
              summary={featuredSpecial.summary}
              publishDate={featuredSpecial.publishDate}
              route={featuredSpecial.route}
              slug={featuredSpecial.slug}
              fullscreenHref={featuredSpecial.file}
            />
          </div>

          <Link
            href={featuredSpecial.route}
            className="block rounded-xl overflow-hidden border border-[#e2dfd7]"
          >
            <img
              src={buildOgImageUrl({
                title: featuredSpecial.title,
                summary: featuredSpecial.summary,
                date: featuredSpecial.publishDate,
                category: "GÜNÜN ÖZEL HABERİ",
              })}
              alt={featuredSpecial.title}
              className="w-full aspect-[1200/630] max-h-[340px] object-cover"
              loading="lazy"
            />
          </Link>

          <div className="space-y-3">
            <h2 className="font-serif-editorial text-xl sm:text-3xl font-bold text-[#121417] leading-snug">
              {featuredSpecial.title}
            </h2>
            <p className="text-sm sm:text-base text-[#374151] leading-relaxed">
              {featuredSpecial.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Link
              href={featuredSpecial.route}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#8b1e3f] text-white text-sm font-semibold hover:bg-[#701631] transition-colors"
            >
              <FileSearch className="w-4 h-4" />
              Özel Haberi / Raporu Aç
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {otherSpecials.length > 0 && (
            <div className="pt-4 border-t border-[#efede7]">
              <div className="text-xs font-mono font-bold text-[#64748b] uppercase tracking-wider mb-3">
                Son Yayımlanan Diğer Özel Dosyalar
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {otherSpecials.map((item) => (
                  <article
                    key={item.slug}
                    className="group rounded-lg border border-[#e2dfd7] bg-[#faf9f6] overflow-hidden hover:border-[#1e3a5f] transition-colors flex flex-col justify-between"
                  >
                    <div>
                      <Link href={item.route} className="block border-b border-[#e2dfd7]">
                        <img
                          src={buildOgImageUrl({
                            title: item.title,
                            summary: item.summary,
                            date: item.publishDate,
                            category: "ÖZEL DOSYA",
                          })}
                          alt={item.title}
                          className="w-full aspect-[1200/630] object-cover"
                          loading="lazy"
                        />
                      </Link>
                      <div className="p-3.5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-mono text-[#8b1e3f] font-semibold">
                            {item.publishDate}
                          </span>
                          <SpecialWhatsappShareBar
                            title={item.title}
                            summary={item.summary}
                            publishDate={item.publishDate}
                            route={item.route}
                            slug={item.slug}
                            fullscreenHref={item.file}
                          />
                        </div>
                        <Link href={item.route} className="block">
                          <div className="text-sm font-bold text-[#121417] group-hover:text-[#1e3a5f] line-clamp-2">
                            {item.title}
                          </div>
                        </Link>
                        <p className="text-xs text-[#4a5568] line-clamp-2 leading-relaxed">
                          {item.summary}
                        </p>
                      </div>
                    </div>
                    <div className="px-3.5 pb-3.5 pt-1">
                      <Link
                        href={item.route}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1e3a5f] hover:text-[#8b1e3f]"
                      >
                        <span>Raporu Aç</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* EWS 23 Ülke Kriz Takvimi Özeti */}
      {topRisk.length > 0 && (
        <section className="bg-white border border-[#e2dfd7] rounded-xl p-5 sm:p-7 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <Globe2 className="w-5 h-5 text-[#8b1e3f]" />
              <h2 className="font-serif-editorial text-xl font-bold text-[#1e3a5f]">
                EWS 23 Ülke Günlük Kriz Takvimi (En Yüksek Riskli 4 Ülke)
              </h2>
            </div>
            <Link
              href="/ews-takvim"
              className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#8b1e3f] hover:underline"
            >
              23 Ülke Takvimini Aç
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {topRisk.map((c) => (
              <div
                key={c.iso3}
                className="rounded-lg border border-[#e2dfd7] bg-[#faf9f6] p-4"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-sm text-[#121417]">
                    {c.countryName}
                  </span>
                  <span className="font-mono text-sm font-bold text-[#8b1e3f]">
                    {c.forward1yScore.toFixed(2)}
                  </span>
                </div>
                <div className="text-[10px] font-mono text-[#64748b] mb-2">
                  2025: {c.v270Score2025.toFixed(2)} (+{c.deltaScore.toFixed(2)})
                </div>
                <div className="text-xs text-[#374151] line-clamp-2">
                  {c.primaryCrisisLabel}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Mimari Akış Şeması */}
      <ArchitectureSchema />

      {/* Arşiv */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#e2dfd7] pb-2">
          <h2 className="font-serif-editorial text-xl font-bold text-[#1e3a5f]">
            Günlük Brifing Arşivi
          </h2>
          <span className="text-xs font-mono text-[#64748b]">
            Toplam {reports.length} bülten
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {reports.map((rep) => (
            <article
              key={rep.slug}
              className="group bg-white border border-[#e2dfd7] rounded-lg overflow-hidden hover:border-[#1e3a5f] transition-colors flex flex-col justify-between"
            >
              <div>
                <Link href={`/rapor/${rep.slug}`} className="block border-b border-[#efede7]">
                  <img
                    src={buildOgImageUrl({
                      title: rep.headline || rep.title,
                      summary: rep.blufPreview,
                      date: rep.date || rep.cutoff,
                      category: "GÜNLÜK BRİFİNG",
                    })}
                    alt={rep.headline || rep.title}
                    className="w-full aspect-[1200/630] object-cover"
                    loading="lazy"
                  />
                </Link>
                <div className="p-5 pb-2 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-mono text-[#8b1e3f]">
                      {rep.cutoff}
                    </div>
                    <SpecialWhatsappShareBar
                      title={rep.headline || rep.title}
                      summary={rep.blufPreview}
                      publishDate={rep.date || rep.cutoff}
                      route={`/rapor/${rep.slug}`}
                      slug={rep.slug}
                    />
                  </div>
                  <Link href={`/rapor/${rep.slug}`} className="block">
                    <h3 className="font-serif-editorial text-lg font-bold text-[#121417] group-hover:text-[#1e3a5f] transition-colors">
                      {rep.headline || rep.title}
                    </h3>
                  </Link>
                  <p className="text-sm text-[#4a5568] line-clamp-3">
                    {rep.blufPreview}
                  </p>
                </div>
              </div>
              <div className="mx-5 mb-5 mt-3 pt-3 border-t border-[#efede7] flex items-center justify-between text-xs font-semibold text-[#1e3a5f]">
                <Link
                  href={`/rapor/${rep.slug}`}
                  className="inline-flex items-center gap-1.5 hover:text-[#8b1e3f]"
                >
                  <span>Raporu Aç</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
