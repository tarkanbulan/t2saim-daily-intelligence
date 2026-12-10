#!/usr/bin/env python3
"""
3 Paralel Küresel Hat (Hava: AIRCOP/PNR · Deniz: CCP/Konteyner · Finans: goAML/Egmont/FIU)
Ülke Kesişim Haber & Sinyal Tarayıcısı ($0 maliyet, keyless, Python 3.11 stdlib)

- 12 stratejik ülke/merkez × 3 paralel hat = 36 çok dilli açık kaynak sorgusu (Google News RSS)
- Sentetik risk puanı ÜRETMEZ; yalnızca gerçek birincil/haber kayıt sayımı ve
  çoklu-hat kesişim (2+ hat aynı ülkede tetiklendiğinde) tespiti yapar.
- Çıktılar:
    1) local_archive/sensors/output_parallel_global_lines.json
    2) local_archive/sensors/PARALLEL_GLOBAL_LINES_REPORT.md
    3) web/public/data/parallel-lines-live.json (sıfır-sızıntı temizlenmiş kamusal özet)
"""
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
import hashlib
import html
import json
import os
from pathlib import Path
import re
import ssl
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

REPO_ROOT = Path(__file__).resolve().parent.parent
ARCHIVE_DIR = REPO_ROOT.parent / "local_archive" / "sensors"
OUT_JSON = ARCHIVE_DIR / "output_parallel_global_lines.json"
OUT_MD = ARCHIVE_DIR / "PARALLEL_GLOBAL_LINES_REPORT.md"
PUBLIC_LIVE_JSON = REPO_ROOT / "public" / "data" / "parallel-lines-live.json"

TIMEOUT_SEC = 15
MAX_WORKERS = 8
USER_AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

LEAK_RE = re.compile(
    r"(T2SAIM|Silvana|LM-[1-4]|DOLGAP|BUNCH|SPOCK|HERMES|SENTINELA|RUFLO|MCMC|"
    r"Daubert|HardVeto|EFMI|Soddy|\bZTJ\b|\bIUY\b|\bSST\b|ACH\+\+|ACH\+|"
    r"Kara Madde|V57|\bB-\d{2}\b|TSA-\d+|08_IntelAIM|BlueFront)",
    re.IGNORECASE,
)

# 12 Ülke × 3 Paralel Küresel Hat (Her ülke kendi dilinde)
COUNTRY_LINE_MATRIX = [
    {
        "iso3": "TUR", "country": "Türkiye", "hl": "tr", "gl": "TR", "ceid": "TR:tr",
        "AIRCOP_HAVA": '("İstanbul Havalimanı" OR "Sabiha Gökçen" OR AIRCOP OR havalimanı) (kokain OR uyuşturucu OR kurye OR yutucu OR valiz)',
        "CCP_DENIZ": '("Mersin Limanı" OR "Ambarlı Limanı" OR İskenderun OR konteyner OR "Gümrükler Muhafaza") (kokain OR uyuşturucu OR yakalandı)',
        "GOAML_FINANS": '(MASAK OR "mal varlığı dondurma" OR "kara para aklama" OR "suç gelirleri") (uyuşturucu OR kripto OR USDT OR bahis)',
    },
    {
        "iso3": "BRA", "country": "Brezilya", "hl": "pt-BR", "gl": "BR", "ceid": "BR:pt-419",
        "AIRCOP_HAVA": '(Guarulhos OR Galeão OR aeroporto OR AIRCOP OR "mula") (cocaína OR droga OR "Polícia Federal" OR prisão)',
        "CCP_DENIZ": '("Porto de Santos" OR Paranaguá OR contêiner OR "Receita Federal") (cocaína OR apreensão OR Europa)',
        "GOAML_FINANS": '(COAF OR "lavagem de dinheiro" OR "bloqueio de bens" OR criptomoedas) (tráfico OR PCC OR "Polícia Federal")',
    },
    {
        "iso3": "PRT", "country": "Portekiz", "hl": "pt-PT", "gl": "PT", "ceid": "PT:pt-150",
        "AIRCOP_HAVA": '("Aeroporto de Lisboa" OR "Aeroporto do Porto" OR "Polícia Judiciária" OR aeroporto) (cocaína OR correio OR droga)',
        "CCP_DENIZ": '(Setúbal OR Sines OR Lisboa OR contentor OR "marítima" OR "Polícia Judiciária") (cocaína OR toneladas OR tráfico)',
        "GOAML_FINANS": '("branqueamento de capitais" OR "Polícia Judiciária" OR "apreensão de bens") (tráfico OR droga OR cripto)',
    },
    {
        "iso3": "ESP", "country": "İspanya", "hl": "es", "gl": "ES", "ceid": "ES:es",
        "AIRCOP_HAVA": '(Barajas OR "El Prat" OR aeropuerto OR "mula") (cocaína OR droga OR "Policía Nacional" OR "Guardia Civil")',
        "CCP_DENIZ": '(Algeciras OR Valencia OR contenedor OR "Guardia Civil" OR "Agencia Tributaria") (cocaína OR narcotráfico OR incautación)',
        "GOAML_FINANS": '(SEPBLAC OR "blanqueo de capitales" OR "embargo de bienes") (narcotráfico OR criptomonedas OR cártel)',
    },
    {
        "iso3": "NLD", "country": "Hollanda", "hl": "nl", "gl": "NL", "ceid": "NL:nl",
        "AIRCOP_HAVA": '(Schiphol OR luchthaven OR "Koninklijke Marechaussee" OR bolletjesslikker) (cocaïne OR drugs OR smokkel)',
        "CCP_DENIZ": '(Rotterdam OR Vlissingen OR haven OR container OR Douane) (cocaïne OR drugs OR onderschept)',
        "GOAML_FINANS": '("FIU-Nederland" OR FIOD OR witwassen OR crypto) (drugs OR cocaïne OR beslag)',
    },
    {
        "iso3": "BEL", "country": "Belçika", "hl": "nl", "gl": "BE", "ceid": "BE:nl",
        "AIRCOP_HAVA": '(Zaventem OR "Brussels Airport" OR luchthaven OR Douane) (cocaïne OR drugs OR smokkel)',
        "CCP_DENIZ": '(Antwerpen OR Zeebrugge OR haven OR container OR Douane) (cocaïne OR drugs OR inbeslagname)',
        "GOAML_FINANS": '(CFI OR CTIF OR witwassen OR "blanchiment") (cocaïne OR drugs OR crypto OR beslag)',
    },
    {
        "iso3": "DEU", "country": "Almanya", "hl": "de", "gl": "DE", "ceid": "DE:de",
        "AIRCOP_HAVA": '("Flughafen Frankfurt" OR Flughafen OR Zoll OR Körperschmuggel) (Kokain OR Drogen OR Kurier)',
        "CCP_DENIZ": '("Hamburger Hafen" OR Bremerhaven OR Container OR Zoll) (Kokain OR Drogen OR beschlagnahmt)',
        "GOAML_FINANS": '(FIU OR Geldwäsche OR BKA OR "Vermögensabschöpfung") (Drogen OR Kokain OR Krypto)',
    },
    {
        "iso3": "GBR", "country": "Birleşik Krallık", "hl": "en-GB", "gl": "GB", "ceid": "GB:en",
        "AIRCOP_HAVA": '(Heathrow OR Gatwick OR Manchester OR "Border Force" OR airport) (cocaine OR drug OR courier OR seized)',
        "CCP_DENIZ": '("London Gateway" OR Felixstowe OR Southampton OR container OR NCA) (cocaine OR drugs OR seized)',
        "GOAML_FINANS": '(NCA OR OFSI OR "money laundering" OR "asset freeze" OR crypto) (cartel OR cocaine OR hawala OR sanctions)',
    },
    {
        "iso3": "USA", "country": "ABD", "hl": "en-US", "gl": "US", "ceid": "US:en",
        "AIRCOP_HAVA": '(CBP OR airport OR JFK OR Miami OR courier) (cocaine OR fentanyl OR methamphetamine OR seized)',
        "CCP_DENIZ": '(CBP OR "Coast Guard" OR container OR port OR maritime) (cocaine OR fentanyl OR cartel OR seized)',
        "GOAML_FINANS": '(OFAC OR FinCEN OR DOJ OR "money laundering" OR USDT) (cartel OR Sinaloa OR CJNG OR fentanyl OR sanctions)',
    },
    {
        "iso3": "CAN", "country": "Kanada", "hl": "en-CA", "gl": "CA", "ceid": "CA:en",
        "AIRCOP_HAVA": '(CBSA OR Pearson OR airport OR courier) (cocaine OR fentanyl OR methamphetamine OR seized)',
        "CCP_DENIZ": '(CBSA OR "Port of Montreal" OR Vancouver OR container) (cocaine OR fentanyl OR seized)',
        "GOAML_FINANS": '(FINTRAC OR "money laundering" OR RCMP OR crypto) (fentanyl OR cartel OR sanctions OR seized)',
    },
    {
        "iso3": "RUS", "country": "Rusya", "hl": "ru", "gl": "RU", "ceid": "RU:ru",
        "AIRCOP_HAVA": '(аэропорт OR Шереметьево OR Домодедово OR ФТС OR курьер) (наркотики OR кокаин OR мефедрон OR контрабанда)',
        "CCP_DENIZ": '(порт OR контейнер OR Санкт-Петербург OR Новороссийск OR ФТС) (кокаин OR наркотики OR изъято)',
        "GOAML_FINANS": '(Росфинмониторинг OR "отмывание денег" OR криптовалюта) (наркотики OR санкции OR арест)',
    },
    {
        "iso3": "CHN_HK", "country": "Çin / Hong Kong", "hl": "en-US", "gl": "US", "ceid": "US:en",
        "AIRCOP_HAVA": '("Hong Kong" OR airport OR "Hong Kong Customs") (cocaine OR methamphetamine OR ketamine OR seized)',
        "CCP_DENIZ": '("Hong Kong Customs" OR container OR Shenzhen OR maritime) (cocaine OR precursor OR fentanyl OR seized)',
        "GOAML_FINANS": '("Hong Kong" OR Macau OR "Chinese money laundering" OR CMLO OR underground banking) (cartel OR fentanyl OR crypto OR laundering)',
    },
]

LINE_LABELS = {
    "AIRCOP_HAVA": "Hava / AIRCOP-PNR",
    "CCP_DENIZ": "Deniz / CCP-Konteyner",
    "GOAML_FINANS": "Finans / goAML-Egmont-FIU",
}


def clean_text(raw: str) -> str:
    txt = html.unescape(raw or "")
    txt = re.sub(r"<[^>]+>", " ", txt)
    txt = LEAK_RE.sub("", txt)
    return re.sub(r"\s+", " ", txt).strip()


def fetch_gnews(entry: dict, line_key: str, query: str, days: int) -> tuple[list[dict], str | None]:
    q_full = f"{query} when:{days}d"
    url = (
        f"https://news.google.com/rss/search?q={urllib.parse.quote(q_full)}"
        f"&hl={entry['hl']}&gl={entry['gl']}&ceid={entry['ceid']}"
    )
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    ctx = ssl.create_default_context()
    items = []
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT_SEC, context=ctx) as resp:
            raw_xml = resp.read().decode("utf-8", errors="replace")
        root = ET.fromstring(raw_xml)
        for el in root.findall(".//item")[:10]:
            title = clean_text(el.findtext("title") or "")
            link = (el.findtext("link") or "").strip()
            pub_raw = (el.findtext("pubDate") or "").strip()
            src_el = el.find("source")
            src_name = clean_text(src_el.text if src_el is not None and src_el.text else "Google News")
            if not title or not link.startswith("http"):
                continue
            try:
                dt = parsedate_to_datetime(pub_raw)
                if dt.tzinfo is None:
                    dt = dt.replace(tzinfo=timezone.utc)
                pub_iso = dt.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")
            except Exception:
                pub_iso = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")

            iid = hashlib.sha256(f"{entry['iso3']}|{line_key}|{title.lower()}".encode("utf-8")).hexdigest()[:14]
            items.append({
                "id": iid,
                "iso3": entry["iso3"],
                "country": entry["country"],
                "line": line_key,
                "lineLabel": LINE_LABELS[line_key],
                "publishedAt": pub_iso,
                "title": title[:180],
                "sourceName": src_name[:80],
                "sourceUrl": link,
            })
        return items, None
    except Exception as exc:
        return [], f"{entry['iso3']}/{line_key}: {exc}"


def run_harvester(days: int = 14) -> None:
    t0 = time.monotonic()
    now_utc = datetime.now(timezone.utc)
    now_tsi = now_utc + timedelta(hours=3)

    tasks = []
    for c in COUNTRY_LINE_MATRIX:
        for lk in ("AIRCOP_HAVA", "CCP_DENIZ", "GOAML_FINANS"):
            tasks.append((c, lk, c[lk]))

    raw_items: list[dict] = []
    errors: list[str] = []

    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as ex:
        futs = {ex.submit(fetch_gnews, c, lk, q, days): (c["iso3"], lk) for c, lk, q in tasks}
        for fut in as_completed(futs):
            its, err = fut.result()
            raw_items.extend(its)
            if err:
                errors.append(err)

    # Tekilleştirme (başlık + ülke)
    seen = {}
    for it in raw_items:
        key = (it["iso3"], it["title"].lower())
        if key not in seen:
            seen[key] = it
    noise_re = re.compile(
        r"(meat\s+cartel|shooter['’]s\s+mother|returned\s+guns|missing\s+\d+-year-old|missing\s+child|"
        r"opposition\s+leader|football|soccer|concert|box\s+office)",
        re.IGNORECASE,
    )
    unique_items = sorted(
        [it for it in seen.values() if not noise_re.search(it.get("title", ""))],
        key=lambda x: x["publishedAt"],
        reverse=True,
    )

    # Ülke × 3 Hat Kesişim Matrisi
    matrix_summary = []
    by_country = defaultdict(lambda: Counter())
    country_names = {c["iso3"]: c["country"] for c in COUNTRY_LINE_MATRIX}
    for it in unique_items:
        by_country[it["iso3"]][it["line"]] += 1

    for c in COUNTRY_LINE_MATRIX:
        iso = c["iso3"]
        cnts = by_country[iso]
        hava = cnts["AIRCOP_HAVA"]
        deniz = cnts["CCP_DENIZ"]
        finans = cnts["GOAML_FINANS"]
        active_lines = sum(1 for v in (hava, deniz, finans) if v > 0)
        matrix_summary.append({
            "iso3": iso,
            "country": country_names[iso],
            "AIRCOP_HAVA": hava,
            "CCP_DENIZ": deniz,
            "GOAML_FINANS": finans,
            "totalSignals": hava + deniz + finans,
            "activeLines": active_lines,
            "tripleIntersection": active_lines == 3,
        })

    matrix_summary.sort(key=lambda x: (x["activeLines"], x["totalSignals"]), reverse=True)
    line_totals = Counter(it["line"] for it in unique_items)
    elapsed = round(time.monotonic() - t0, 2)

    payload = {
        "generatedUtc": now_utc.isoformat().replace("+00:00", "Z"),
        "generatedTsi": now_tsi.strftime("%d.%m.%Y %H:%M UTC+3"),
        "windowDays": days,
        "totalQueries": len(tasks),
        "uniqueSignals": len(unique_items),
        "lineTotals": dict(line_totals),
        "tripleIntersectionCountries": [m["country"] for m in matrix_summary if m["tripleIntersection"]],
        "countryIntersectionMatrix": matrix_summary,
        "errors": errors,
        "items": unique_items,
    }

    serialized = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    if LEAK_RE.findall(serialized):
        print("[VETO] ZERO-LEAK BREACH IN PARALLEL LINES!", file=sys.stderr)
        sys.exit(2)

    ARCHIVE_DIR.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(serialized, encoding="utf-8")

    # Kamusal canlı JSON (en taze 60 kayıt + kesişim matrisi)
    pub_payload = {
        "generatedUtc": payload["generatedUtc"],
        "generatedTsi": payload["generatedTsi"],
        "windowDays": days,
        "uniqueSignals": len(unique_items),
        "lineTotals": dict(line_totals),
        "tripleIntersectionCountries": payload["tripleIntersectionCountries"],
        "countryIntersectionMatrix": matrix_summary,
        "items": unique_items[:60],
    }
    PUBLIC_LIVE_JSON.parent.mkdir(parents=True, exist_ok=True)
    PUBLIC_LIVE_JSON.write_text(json.dumps(pub_payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # Markdown Özet Raporu
    md = [
        f"# 3 Paralel Küresel Hat (AIRCOP × CCP × goAML/Egmont) Ülke Kesişim Raporu",
        f"- **Tarih:** {payload['generatedTsi']} | **Pencere:** Son {days} gün | **Sorgu:** {len(tasks)} (12 Ülke × 3 Hat) | **Tekil Olay:** `{len(unique_items)}` | **Hata:** `{len(errors)}` | **Süre:** `{elapsed}s`",
        f"- **3'lü Tam Kesişim (Hava + Deniz + Finans aynı anda aktif):** {', '.join(payload['tripleIntersectionCountries']) or 'Yok'}",
        "",
        "| Ülke | Hava (AIRCOP) | Deniz (CCP) | Finans (goAML/FIU) | Aktif Hat | Toplam |",
        "|---|---:|---:|---:|---:|---:|",
    ]
    for m in matrix_summary:
        badge = "3/3 TAM KESİŞİM" if m["tripleIntersection"] else f"{m['activeLines']}/3"
        md.append(f"| **{m['country']}** (`{m['iso3']}`) | {m['AIRCOP_HAVA']} | {m['CCP_DENIZ']} | {m['GOAML_FINANS']} | {badge} | {m['totalSignals']} |")
    OUT_MD.write_text("\n".join(md) + "\n", encoding="utf-8")

    print(
        f"[OK] PARALLEL_GLOBAL_LINES | QUERIES={len(tasks)} UNIQUE={len(unique_items)} "
        f"LINES={dict(line_totals)} TRIPLE_COUNTRIES={len(payload['tripleIntersectionCountries'])} "
        f"ERRORS={len(errors)} LEAKS=0 ELAPSED={elapsed}s"
    )
    for m in matrix_summary[:6]:
        print(f"  {m['iso3']}: HAVA={m['AIRCOP_HAVA']} DENIZ={m['CCP_DENIZ']} FINANS={m['GOAML_FINANS']} (TOT={m['totalSignals']})")


if __name__ == "__main__":
    d = 14
    if "--days" in sys.argv:
        idx = sys.argv.index("--days")
        if idx + 1 < len(sys.argv):
            d = int(sys.argv[idx + 1])
    run_harvester(days=d)
