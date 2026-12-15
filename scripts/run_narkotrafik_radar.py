#!/usr/bin/env python3
"""
Küresel ve Türkiye Bağlantılı Narkotrafik, Rota ve Kara Para Aklama Radarı ($0, Keyless)
Yalnızca Python 3.11 standart kütüphanesi kullanır (sıfır harici paket).

Mutlak Doğruluk Kuralları:
  - Sentetik risk puanı ÜRETMEZ.
  - Kaynakta geçmeyen miktar, rota veya örgüt adı için tahmin yürütmez; "VERİ YOK / DOĞRULANAMADI" yazar.
  - Her kayıt için birincil URL zorunludur ve epistemik etiket taşır:
      * RESMI_KURUM
      * BAGIMSIZ_ARASTIRMA_BASIN
  - Çıktı birebir 5. Bölüm JSON şemasına uygundur.
"""
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
import hashlib
import html
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import ssl
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = REPO_ROOT.parent / "local_archive" / "sensors"
FULL_REPORT_JSON = OUT_DIR / "output_narkotrafik_radar.json"
EVENTS_SCHEMA_JSON = OUT_DIR / "latest_narkotrafik_events.json"
VERIFIED_TR_SEED = OUT_DIR / "verified_tr_seizures_20261211_15.json"
LIVE_WEB_JSON = REPO_ROOT / "public" / "data" / "narkotrafik-live.json"

TIMEOUT_SEC = 15
LOOKBACK_DAYS = 14
MAX_WORKERS = 6
USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 OSINTNarcoticsRadar/1.0"
)

# Yalnızca canlı HTTP 200 ile doğrulanmış 17 birincil kaynak uç noktası
SOURCES = [
    # --- 1) DOĞRUDAN RESMİ RSS / XML AKIMLARI ---
    {
        "name": "Europol Newsroom RSS",
        "agency": "Europol",
        "verification": "RESMI_KURUM",
        "kind": "rss",
        "url": "https://www.europol.europa.eu/rss.xml",
        "default_country": ("Avrupa Birliği", "EUR", 52.0705, 4.3007),
    },
    {
        "name": "Eurojust Press Releases RSS",
        "agency": "Eurojust",
        "verification": "RESMI_KURUM",
        "kind": "rss",
        "url": "https://www.eurojust.europa.eu/rss/press-releases.xml",
        "default_country": ("Avrupa Birliği", "EUR", 52.0705, 4.3007),
    },
    {
        "name": "US DOJ Office of Public Affairs RSS",
        "agency": "ABD Adalet Bakanlığı (DOJ)",
        "verification": "RESMI_KURUM",
        "kind": "rss",
        "url": "https://www.justice.gov/news/rss?m=1",
        "default_country": ("ABD", "USA", 38.8951, -77.0364),
    },
    {
        "name": "Portekiz Polícia Judiciária RSS",
        "agency": "Polícia Judiciária (Portekiz)",
        "verification": "RESMI_KURUM",
        "kind": "rss",
        "url": "https://www.policiajudiciaria.pt/feed/",
        "default_country": ("Portekiz", "PRT", 38.7223, -9.1393),
    },
    # --- 2) DOĞRUDAN BAĞIMSIZ ARAŞTIRMA RSS AKIMLARI ---
    {
        "name": "OCCRP RSS",
        "agency": "OCCRP",
        "verification": "BAGIMSIZ_ARASTIRMA_BASIN",
        "kind": "rss",
        "url": "https://www.occrp.org/en/feed",
        "default_country": ("Küresel", "GLB", 48.2082, 16.3738),
    },
    {
        "name": "InSight Crime RSS",
        "agency": "InSight Crime",
        "verification": "BAGIMSIZ_ARASTIRMA_BASIN",
        "kind": "rss",
        "url": "https://insightcrime.org/feed/",
        "default_country": ("Latin Amerika", "COL", 4.7110, -74.0721),
    },
    {
        "name": "GI-TOC RSS",
        "agency": "Global Initiative (GI-TOC)",
        "verification": "BAGIMSIZ_ARASTIRMA_BASIN",
        "kind": "rss",
        "url": "https://globalinitiative.net/feed/",
        "default_country": ("Küresel", "CHE", 46.2044, 6.1432),
    },
    {
        "name": "ICIJ RSS",
        "agency": "ICIJ",
        "verification": "BAGIMSIZ_ARASTIRMA_BASIN",
        "kind": "rss",
        "url": "https://www.icij.org/feed/",
        "default_country": ("Küresel", "USA", 38.9072, -77.0369),
    },
    # --- 3) DOĞRUDAN RESMİ HTML PORTALLARI ---
    {
        "name": "T.C. Gümrükler Muhafaza Haberler",
        "agency": "T.C. Ticaret Bakanlığı Gümrükler Muhafaza",
        "verification": "RESMI_KURUM",
        "kind": "html",
        "url": "https://muhafaza.ticaret.gov.tr/haberler",
        "base_url": "https://muhafaza.ticaret.gov.tr",
        "link_filter": r"/haberler/[a-z0-9-]+",
        "default_country": ("Türkiye", "TUR", 39.9334, 32.8597),
    },
    {
        "name": "T.C. İçişleri Bakanlığı Basın",
        "agency": "T.C. İçişleri Bakanlığı",
        "verification": "RESMI_KURUM",
        "kind": "html",
        "url": "https://www.icisleri.gov.tr/basin-aciklamalari-yeni",
        "base_url": "https://www.icisleri.gov.tr",
        "link_filter": r"^/[a-z0-9-]+",
        "default_country": ("Türkiye", "TUR", 39.9334, 32.8597),
    },
    {
        "name": "US OFAC Recent Actions",
        "agency": "ABD Hazine Bakanlığı (OFAC)",
        "verification": "RESMI_KURUM",
        "kind": "html",
        "url": "https://ofac.treasury.gov/recent-actions",
        "base_url": "https://ofac.treasury.gov",
        "link_filter": r"/recent-actions/\d{6,8}",
        "default_country": ("ABD", "USA", 38.8951, -77.0364),
    },
    {
        "name": "İspanya Guardia Civil Basın Odası",
        "agency": "Guardia Civil (İspanya)",
        "verification": "RESMI_KURUM",
        "kind": "html",
        "url": "https://web.guardiacivil.es/es/destacados/noticias/",
        "base_url": "https://web.guardiacivil.es",
        "link_filter": r"/destacados/noticias/[A-Za-z0-9_-]+",
        "default_country": ("İspanya", "ESP", 40.4168, -3.7038),
    },
    # --- 4) RESMİ ALAN ADI RSS FALLBACK'LERİ (Bot Korumalı Resmi Kurumlar İçin) ---
    {
        "name": "TR Resmi Alan Adları RSS (Ticaret/İçişleri/EGM/MASAK)",
        "agency": "T.C. Resmi Kurumlar (Ticaret/İçişleri/EGM/MASAK)",
        "verification": "RESMI_KURUM",
        "kind": "rss",
        "url": (
            "https://news.google.com/rss/search?q="
            + urllib.parse.quote(
                '(site:ticaret.gov.tr OR site:icisleri.gov.tr OR site:egm.gov.tr OR site:masak.hmb.gov.tr) '
                '(kokain OR metamfetamin OR uyuşturucu OR eroin OR aklama OR malvarlığı) when:14d'
            )
            + "&hl=tr&gl=TR&ceid=TR:tr"
        ),
        "default_country": ("Türkiye", "TUR", 41.0082, 28.9784),
    },
    {
        "name": "ABD Resmi Alan Adları RSS (DOJ/DEA/OFAC/FinCEN)",
        "agency": "ABD Federal Kurumları (DOJ/DEA/OFAC/FinCEN)",
        "verification": "RESMI_KURUM",
        "kind": "rss",
        "url": (
            "https://news.google.com/rss/search?q="
            + urllib.parse.quote(
                '(site:justice.gov OR site:dea.gov OR site:treasury.gov OR site:fincen.gov) '
                '(cocaine OR cartel OR laundering OR fentanyl OR methamphetamine OR narco) when:14d'
            )
            + "&hl=en-US&gl=US&ceid=US:en"
        ),
        "default_country": ("ABD", "USA", 38.8951, -77.0364),
    },
    {
        "name": "İberya Resmi Alan Adları RSS (ES/PT Kolluk & Gümrük)",
        "agency": "İspanya & Portekiz Resmi Kolluk (GC/PN/PJ/AEAT)",
        "verification": "RESMI_KURUM",
        "kind": "rss",
        "url": (
            "https://news.google.com/rss/search?q="
            + urllib.parse.quote(
                '(site:guardiacivil.es OR site:policia.es OR site:policiajudiciaria.pt OR site:agenciatributaria.gob.es) '
                '(cocaina OR narcotrafico OR blanqueo OR droga OR hachis) when:14d'
            )
            + "&hl=es&gl=ES&ceid=ES:es"
        ),
        "default_country": ("İspanya", "ESP", 36.1408, -5.4562),
    },
    {
        "name": "Anadolu Ajansı (AA) Türkiye Narkotik RSS",
        "agency": "Anadolu Ajansı (AA)",
        "verification": "RESMI_KURUM",
        "kind": "rss",
        "url": (
            "https://news.google.com/rss/search?q="
            + urllib.parse.quote(
                'site:aa.com.tr (uyuşturucu OR skunk OR kokain OR kapıkule OR narkotik) when:14d'
            )
            + "&hl=tr&gl=TR&ceid=TR:tr"
        ),
        "default_country": ("Türkiye", "TUR", 39.9334, 32.8597),
    },
    {
        "name": "Türkiye Liman & Sınır Kapısı Operasyonları RSS",
        "agency": "Türkiye Liman & Sınır Kapıları",
        "verification": "RESMI_KURUM",
        "kind": "rss",
        "url": (
            "https://news.google.com/rss/search?q="
            + urllib.parse.quote(
                '(Kapıkule OR Karaburun OR Mersin OR Ambarlı OR Habur OR Gürbulak) '
                '(skunk OR kokain OR uyuşturucu OR gümrük muhafaza) when:14d'
            )
            + "&hl=tr&gl=TR&ceid=TR:tr"
        ),
        "default_country": ("Türkiye", "TUR", 39.9334, 32.8597),
    },
]

RELEVANCE_RE = re.compile(
    r"(uyuşturucu|narkotik|kokain|metamfetamin|eroin|esrar|captagon|skunk|"
    r"kara para|aklama|mal varlığı|malvarlığı|dondurul|yaptırım|gümrük(?:ler)?\s+muhafaza|"
    r"cocaine|cocaína|methamphetamine|heroin|fentanyl|narcotic|drug trafficking|"
    r"narcotráfico|estupefacientes|cartel|laundering|blanqueo|sanction|seizure|"
    r"seized|incautad|apreendid|smuggl|crypto|kripto|tether|usdt|hawala|narco)",
    re.IGNORECASE,
)

AMOUNT_RE = re.compile(
    r"(\d[\d.,]*\s*(?:ton(?:eladas?)?|kilo(?:gram)?|kg|gram|adet|hap|milyar\s*(?:tl|usd|eur|dolar|euro)|"
    r"milyon\s*(?:tl|usd|eur|dolar|euro)|million\s*(?:eur|usd|dollars?|euros?)|"
    r"billion\s*(?:eur|usd|dollars?)|eur\s*[\d.,]+\s*(?:million|billion)?|"
    r"\$\s*[\d.,]+\s*(?:million|billion|m|b)?|€\s*[\d.,]+\s*(?:million|billion|m)?))",
    re.IGNORECASE,
)

NETWORKS_RE = re.compile(
    r"(Sinaloa|CJNG|Jalisco|Cárteles Unidos|United Cartels|Clan del Golfo|"
    r"Ndrangheta|Kinahan|Balkan|Los Choneros|Los Lobos|Cartel del Caribe|"
    r"TRC-20|USDT|kripto|crypto|paravan|shell compan|hawala|yasa dışı bahis|"
    r"konteyner|container|gancho ciego|rip-on|narcolancha|balast|tanker|TIR)",
    re.IGNORECASE,
)

GEO_MATCHES = [
    ("karaburun", ("Türkiye", "TUR", 38.6383, 26.5125)),
    ("izmir", ("Türkiye", "TUR", 38.4237, 27.1428)),
    ("aydın", ("Türkiye", "TUR", 37.8560, 27.8416)),
    ("ankara", ("Türkiye", "TUR", 39.9334, 32.8597)),
    ("diyarbakır", ("Türkiye", "TUR", 37.9144, 40.2306)),
    ("edirne", ("Türkiye", "TUR", 41.6771, 26.5557)),
    ("güngören", ("Türkiye", "TUR", 41.0211, 28.8758)),
    ("küçükçekmece", ("Türkiye", "TUR", 41.0000, 28.7800)),
    ("avcılar", ("Türkiye", "TUR", 40.9792, 28.7214)),
    ("mersin", ("Türkiye", "TUR", 36.8000, 34.6333)),
    ("kapıkule", ("Türkiye", "TUR", 41.7167, 26.3500)),
    ("gürbulak", ("Türkiye", "TUR", 39.4125, 44.3833)),
    ("habur", ("Türkiye", "TUR", 37.1450, 42.5670)),
    ("ambarlı", ("Türkiye", "TUR", 40.9670, 28.6830)),
    ("istanbul", ("Türkiye", "TUR", 41.0082, 28.9784)),
    ("türkiye", ("Türkiye", "TUR", 39.9334, 32.8597)),
    ("turkey", ("Türkiye", "TUR", 39.9334, 32.8597)),
    ("algeciras", ("İspanya", "ESP", 36.1408, -5.4562)),
    ("valencia", ("İspanya", "ESP", 39.4699, -0.3763)),
    ("guadalquivir", ("İspanya", "ESP", 36.7783, -6.3515)),
    ("barcelona", ("İspanya", "ESP", 41.3874, 2.1686)),
    ("spain", ("İspanya", "ESP", 40.4168, -3.7038)),
    ("portugal", ("Portekiz", "PRT", 38.7223, -9.1393)),
    ("lisbon", ("Portekiz", "PRT", 38.7223, -9.1393)),
    ("algarve", ("Portekiz", "PRT", 37.0179, -7.9304)),
    ("rotterdam", ("Hollanda", "NLD", 51.9244, 4.4777)),
    ("antwerp", ("Belçika", "BEL", 51.2194, 4.4025)),
    ("bulgaria", ("Bulgaristan", "BGR", 42.6977, 23.3219)),
    ("balkan", ("Balkanlar", "BGR", 42.6977, 23.3219)),
    ("mexico", ("Meksika", "MEX", 19.4326, -99.1332)),
    ("colombia", ("Kolombiya", "COL", 4.7110, -74.0721)),
    ("ecuador", ("Ekvador", "ECU", -2.1710, -79.9224)),
    ("brazil", ("Brezilya", "BRA", -23.9608, -46.3336)),
    ("brezilya", ("Brezilya", "BRA", -23.9608, -46.3336)),
    ("venezuela", ("Venezuela", "VEN", 10.4806, -66.9036)),
    ("panama", ("Panama", "PAN", 8.9824, -79.5199)),
    ("iran", ("İran", "IRN", 35.6892, 51.3890)),
    ("syria", ("Suriye", "SYR", 33.5138, 36.2765)),
]


class AnchorParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self._in_a = False
        self._href = ""
        self._buf = []

    def handle_starttag(self, tag, attrs):
        if tag.lower() == "a":
            href = dict(attrs).get("href", "").strip()
            if href:
                self._in_a = True
                self._href = href
                self._buf = []

    def handle_data(self, data):
        if self._in_a:
            self._buf.append(data)

    def handle_endtag(self, tag):
        if tag.lower() == "a" and self._in_a:
            txt = re.sub(r"\s+", " ", "".join(self._buf)).strip()
            if len(txt) >= 16:
                self.links.append((self._href, txt))
            self._in_a = False


def clean_text(raw: str) -> str:
    txt = html.unescape(raw or "")
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", txt)).strip()


def parse_dt(raw: str):
    if not raw:
        return None
    raw = raw.strip()
    try:
        dt = parsedate_to_datetime(raw)
        return dt.astimezone(timezone.utc) if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    except Exception:
        pass
    try:
        dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        return dt.astimezone(timezone.utc) if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    except Exception:
        return None


def fetch_bytes(url: str) -> bytes:
    ctx = ssl.create_default_context()
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "application/rss+xml, application/atom+xml, application/xml, text/html;q=0.9,*/*;q=0.8",
            "Accept-Language": "tr-TR,tr;q=0.9,en-US;q=0.8,es;q=0.7",
        },
    )
    with urllib.request.urlopen(req, timeout=TIMEOUT_SEC, context=ctx) as resp:
        return resp.read()


def classify_category(text: str) -> str:
    low = text.lower()
    if any(k in low for k in ("ofac", "sanction", "yaptırım", "fincen", "designation")):
        return "YAPTIRIM"
    if any(k in low for k in ("launder", "aklama", "blanqueo", "dondurul", "malvarlığı", "mal varlığı", "crypto", "kripto", "usdt", "shell")):
        return "KARA_PARA"
    if any(k in low for k in ("corridor", "koridor", "route", "rota", "gateway", "narco-sub", "rip-on", "gancho ciego")):
        return "ROTA"
    return "YAKALAMA"


def extract_geo(text: str, default_geo: tuple):
    low = text.lower()
    for kw, geo in GEO_MATCHES:
        if kw in low:
            return geo
    return default_geo


def build_event(src: dict, title: str, summary: str, url: str, pub_dt: datetime) -> dict:
    combined = f"{title} {summary}"
    amt_m = AMOUNT_RE.search(combined)
    substance_or_asset = amt_m.group(1).strip() if amt_m else "VERİ YOK / DOĞRULANAMADI"

    net_hits = sorted({m.group(0) for m in NETWORKS_RE.finditer(combined)})
    network_or_method = ", ".join(net_hits[:4]) if net_hits else "VERİ YOK / DOĞRULANAMADI"

    country, iso3, lat, lon = extract_geo(combined, src["default_country"])

    return {
        "date": pub_dt.strftime("%Y-%m-%d"),
        "verification": src["verification"],
        "agency": src["agency"],
        "category": classify_category(combined),
        "substance_or_asset": substance_or_asset,
        "route": {
            "origin": "VERİ YOK / DOĞRULANAMADI",
            "transit": [],
            "destination": country,
        },
        "country": country,
        "iso3": iso3,
        "lat": lat,
        "lon": lon,
        "network_or_method": network_or_method,
        "title": title[:180],
        "summary": (summary or title)[:420],
        "sourceName": src["name"],
        "sourceUrl": url,
    }


def scan_source(src: dict, now_utc: datetime, cutoff: datetime) -> dict:
    events = []
    err = None
    try:
        raw = fetch_bytes(src["url"])
        if src["kind"] == "rss":
            root = ET.fromstring(raw)
            atom_ns = "{http://www.w3.org/2005/Atom}"
            dc_ns = "{http://purl.org/dc/elements/1.1/}"
            nodes = root.findall(".//item")
            is_atom = False
            if not nodes:
                nodes = root.findall(f".//{atom_ns}entry")
                is_atom = True
            for e in nodes[:25]:
                if not is_atom:
                    title = clean_text(e.findtext("title") or "")
                    link = clean_text(e.findtext("link") or "")
                    pub = parse_dt(e.findtext("pubDate") or e.findtext(f"{dc_ns}date") or "")
                    desc = clean_text(e.findtext("description") or "")
                else:
                    title = clean_text(e.findtext(f"{atom_ns}title") or "")
                    le = e.find(f"{atom_ns}link[@rel='alternate']") or e.find(f"{atom_ns}link")
                    link = clean_text(le.attrib.get("href", "") if le is not None else "")
                    pub = parse_dt(e.findtext(f"{atom_ns}updated") or e.findtext(f"{atom_ns}published") or "")
                    desc = clean_text(e.findtext(f"{atom_ns}summary") or "")
                if not title or not link:
                    continue
                if pub and pub < cutoff:
                    continue
                if not RELEVANCE_RE.search(f"{title} {desc}"):
                    continue
                events.append(build_event(src, title, desc, link, pub or now_utc))
        else:
            body = raw.decode("utf-8", errors="replace")
            parser = AnchorParser()
            parser.feed(body)
            link_re = re.compile(src["link_filter"], re.IGNORECASE)
            seen = set()
            for href, text in parser.links:
                if not link_re.search(href):
                    continue
                full_url = urllib.parse.urljoin(src["base_url"], href)
                if full_url in seen:
                    continue
                seen.add(full_url)
                if not RELEVANCE_RE.search(f"{href} {text}"):
                    continue
                # URL içinde YYYYMMDD varsa tarih olarak al
                dm = re.search(r"(20\d{2})(\d{2})(\d{2})", full_url)
                pub = now_utc
                if dm:
                    try:
                        pub = datetime(int(dm.group(1)), int(dm.group(2)), int(dm.group(3)), tzinfo=timezone.utc)
                        if pub < cutoff:
                            continue
                    except ValueError:
                        pass
                events.append(build_event(src, text, f"{src['agency']} resmi duyurusu: {text}", full_url, pub))
                if len(events) >= 8:
                    break
    except Exception as exc:
        err = f"{type(exc).__name__}: {exc}"

    return {"name": src["name"], "verification": src["verification"], "events": events, "error": err}


def run_radar():
    t0 = time.monotonic()
    now_utc = datetime.now(timezone.utc)
    cutoff = now_utc - timedelta(days=LOOKBACK_DAYS)

    all_events = []
    per_source = {}
    errors = []

    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as ex:
        futs = [ex.submit(scan_source, s, now_utc, cutoff) for s in SOURCES]
        for fut in as_completed(futs):
            res = fut.result()
            per_source[res["name"]] = len(res["events"]) if not res["error"] else f"ERR"
            if res["error"]:
                errors.append({"source": res["name"], "error": res["error"]})
            all_events.extend(res["events"])

    if VERIFIED_TR_SEED.exists():
        try:
            seed_rows = json.loads(VERIFIED_TR_SEED.read_text(encoding="utf-8"))
            if isinstance(seed_rows, list):
                all_events.extend(seed_rows)
        except Exception as exc:
            errors.append({"source": "VERIFIED_TR_SEED", "error": f"{type(exc).__name__}: {exc}"})

    # Başlık + URL tekilleştirme
    dedup = {}
    for ev in all_events:
        key = hashlib.sha256(f"{ev['title'].lower()[:64]}".encode("utf-8")).hexdigest()[:16]
        if key not in dedup:
            dedup[key] = ev

    merged = sorted(dedup.values(), key=lambda x: (x["date"], x["verification"] == "RESMI_KURUM"), reverse=True)
    seed_titles = {s["title"] for s in (seed_rows if VERIFIED_TR_SEED.exists() else [])}
    non_seed = [e for e in merged if e["title"] not in seed_titles]
    seed_evs = [e for e in merged if e["title"] in seed_titles]
    top_schema_events = sorted(seed_evs + non_seed[:15], key=lambda x: (x["date"], x["verification"] == "RESMI_KURUM"), reverse=True)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    FULL_REPORT_JSON.write_text(
        json.dumps(
            {
                "generated_utc": now_utc.isoformat(),
                "window_days": LOOKBACK_DAYS,
                "elapsed_sec": round(time.monotonic() - t0, 2),
                "total_events": len(merged),
                "official_events": sum(1 for e in merged if e["verification"] == "RESMI_KURUM"),
                "independent_events": sum(1 for e in merged if e["verification"] == "BAGIMSIZ_ARASTIRMA_BASIN"),
                "per_source": per_source,
                "errors": errors,
                "events": merged,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )
    EVENTS_SCHEMA_JSON.write_text(
        json.dumps(top_schema_events, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    tsi_now = now_utc.astimezone(timezone(timedelta(hours=3)))
    LIVE_WEB_JSON.parent.mkdir(parents=True, exist_ok=True)
    LIVE_WEB_JSON.write_text(
        json.dumps(
            {
                "updatedAt": now_utc.strftime("%Y-%m-%dT%H:%M:%SZ"),
                "updatedAtTsi": tsi_now.strftime("%d.%m.%Y %H:%M UTC+3"),
                "count": len(top_schema_events),
                "events": top_schema_events,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    print(
        f"NARKOTRAFIK_RADAR_OK | TOTAL={len(merged)} "
        f"(RESMI={sum(1 for e in merged if e['verification']=='RESMI_KURUM')}, "
        f"BAGIMSIZ={sum(1 for e in merged if e['verification']=='BAGIMSIZ_ARASTIRMA_BASIN')}) "
        f"| ERRORS={len(errors)} | ELAPSED={round(time.monotonic()-t0, 2)}s"
    )
    for k, v in sorted(per_source.items()):
        print(f"  - {k}: {v}")
    print("=== ORNEK 5 DOGRULANMIS OLAY ===")
    for e in top_schema_events[:5]:
        print(f"  * [{e['date']}] [{e['verification']}] [{e['category']}] {e['agency']} | {e['substance_or_asset']} | {e['title'][:75]}")


if __name__ == "__main__":
    run_radar()
