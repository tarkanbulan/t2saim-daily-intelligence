#!/usr/bin/env python3
"""
Çok Katmanlı Bağımsız Açık Kaynak Sinyal & Koridor Yakınsama Motoru
($0 maliyet, keyless, yalnızca Python 3.11 standart kütüphanesi)

Mimari:
  - 5 Kamusal Katman (Modül A/B/C/D/E) paralel taranır (ThreadPoolExecutor):
      * Katman A: Türkiye Hattı & Küresel Organize Suç (OCCRP, GI-TOC, InSight Crime, TR Gümrük/Narkotik, US DEA/OFAC/DOJ)
      * Katman B: Latin Amerika – İberya – AB – Balkan Koridorları (Eurojust, Europol, Rio Times, ES/PT Kolluk)
      * Katman C: Resmi Mali Yaptırım, El Koyma & AML (UK OFSI Atom, US CBP, OFAC/FinCEN/EPPO/MASAK kademeli fallback)
      * Katman D: Makro Kırılganlık (World Bank WDI v2 + IMF DataMapper API) & Gölge Filo / Dijital Havala
      * Katman E: Kurumsal OSINT (OpenSanctions PEP / ICIJ OffshoreLeaks) & OpenSky Canlı ADS-B Hava Koridoru
  - 1 İzole Özel Katman (--with-private, YALNIZCA repo dışı yerel dizine yazılır, ASLA git/public'e girmez):
      * T.C. Sayıştay Başkanlığı Rapor Portalı
      * GitHub Trending & Agent Architecture Search API
  - Kalıcı SQLite durum/delta hafızası: yeni sinyalleri ve OpenSky / koridor değişimlerini ölçer.
  - Çapraz-Katman Koridor Yakınsaması: aynı stratejik koridorda kaç bağımsız katmanın eşzamanlı
    tetiklendiğini gerçek kayıt sayımıyla hesaplar (sentetik skor üretmez).
  - Çift katmanlı sıfır-sızıntı zırhı + devre kesici (veto): ihlal görürse git push yapmaz.
"""
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
import hashlib
import html
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import sqlite3
import ssl
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

REPO_ROOT = Path(__file__).resolve().parent.parent
FEED_FILE = REPO_ROOT / "content" / "radar-feed" / "feed.json"
NARKO_LIVE_FILE = REPO_ROOT / "public" / "data" / "narkotrafik-live.json"
BUILD_INDEX_SCRIPT = REPO_ROOT / "scripts" / "build_published_index.py"
DEFAULT_PRIVATE_DIR = (
    Path("/home/tarka/daily-intel/private_intel")
    if os.name != "nt" and Path("/home/tarka/daily-intel").exists()
    else REPO_ROOT.parent / "local_archive" / "private_intel"
)

TIMEOUT_SEC = 15
MAX_WORKERS = 6
WINDOW_HOURS = 168  # 7 günlük pencere
MAX_PUBLIC_ITEMS = 25
USER_AGENT = (
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 AcademicResearchSensor/2.0"
)

# Çift katmanlı sıfır-sızıntı deseni (kamusal çıktıda ASLA yer alamaz)
LEAK_RE = re.compile(
    r"(T2SAIM|Silvana|LM-[1-4]|DOLGAP|BUNCH|SPOCK|HERMES|SENTINELA|RUFLO|MCMC|"
    r"Daubert|HardVeto|EFMI|Soddy|\bZTJ\b|\bIUY\b|\bSST\b|ACH\+\+|ACH\+|"
    r"Kara Madde|V57|\bB-\d{2}\b|TSA-\d+|08_IntelAIM|BlueFront|Analitik Kesişimi)",
    re.IGNORECASE,
)

DSRB9 = ["CAN", "ALB", "BEL", "GRC", "LVA", "LUX", "ROU", "TUR", "UKR"]

CORRIDORS = {
    "Türkiye & Doğu Akdeniz": [
        "türkiye", "turkey", "mersin", "istanbul", "ankara", "kapıkule",
        "habur", "masak", "tcmb", "doğu akdeniz", "opensky", "gürbulak", "ambarlı",
    ],
    "Hürmüz & Körfez / İran": [
        "hormuz", "hürmüz", "iran", "gulf", "körfez", "tanker", "vlcc",
        "red sea", "kızıldeniz", "bab el", "shadow fleet", "gölge filo",
    ],
    "AB / AMLA & Avrupa Limanları": [
        "amla", "europol", "eurojust", "eppo", "rotterdam", "antwerp",
        "algeciras", "valencia", "hamburg", "lisbon", "avrupa", "belçika", "ofsi",
    ],
    "ABD / OFAC & FinCEN": [
        "ofac", "fincen", "treasury", "doj", "cbp", "dea", "sanction", "yaptırım",
    ],
    "Dijital Havala & Kripto Akışı": [
        "usdt", "tether", "bitfinex", "trc-20", "stablecoin", "crypto",
        "kripto", "wallet", "havala", "whale alert", "launder", "aklama",
    ],
    "Latin Amerika – Balkan Narkotrafik": [
        "colombia", "kolombiya", "ecuador", "ekvador", "brazil", "brezilya",
        "cocaine", "kokain", "balkan", "cartel", "kartel", "narcotrafico",
    ],
    "Makro Kırılganlık & Yaptırım Uyum": [
        "world bank", "imf", "fatf", "unodc", "fintrac", "opensanctions",
        "offshoreleaks", "dsrb", "kamu borcu", "gsyh",
    ],
}

MODUL_A_KEYWORDS = re.compile(
    r"(uyuşturucu|narkotik|metamfetamin|kokain|eroin|esrar|captagon|kaçakçılık|"
    r"gümrük|muhafaza|yakala|ele geçir|mersin|ambarlı|iskenderun|kapıkule|habur|"
    r"gürbulak|ipsala|yaptırım|aklama|masak|el konuldu|narcotics|cocaine|heroin|"
    r"methamphetamine|fentanyl|smuggling|seizure|seized|trafficking|sanction|"
    r"cartel|organized crime|money laundering|corruption|fraud|türkiye|turkey)",
    re.IGNORECASE,
)

MODUL_B_KEYWORDS = (
    "cocaine", "kokain", "drug", "narcotic", "trafficking", "seizure", "seized",
    "smuggl", "cartel", "container", "port", "maritime", "vessel", "cargo",
    "colombia", "ecuador", "brazil", "panama", "algeciras", "valencia", "lisbon",
    "antwerp", "rotterdam", "hamburg", "balkan", "mediterranean", "launder",
    "organised crime", "organized crime", "criminal network", "arrest", "droga",
)

MODUL_C_KEYWORDS = re.compile(
    r"\b(sanction\w*|seiz\w*|forfeit\w*|froze\w*|freez\w*|penalt\w*|fine[sd]?|"
    r"launder\w*|fraud\w*|illicit|shadow|shell|ofac|fincen|ofsi|eppo|europol|"
    r"masak|cbp|treasury|asset\w*|crypto\w*|vat|customs|smuggl\w*|cocaine|drug|"
    r"dondur\w*|el\s+koyma|yaptırım\w*|mal\s+varlığı)\b",
    re.IGNORECASE,
)

GITHUB_KEYWORDS = (
    "memory", "persistent", "reflection", "self-healing", "self-improving",
    "sycophancy", "adversarial", "council", "critique", "verification",
    "trajectory", "episodic", "agent", "mcp", "llm", "rag", "swarm", "eval",
)


# ---------------------------------------------------------------------------
# Yardımcı Araçlar
# ---------------------------------------------------------------------------
def clean_text(raw: str) -> str:
    txt = html.unescape(raw or "")
    txt = re.sub(r"<[^>]+>", " ", txt)
    return re.sub(r"\s+", " ", txt).strip()


def scrub_public(text: str) -> str:
    s = LEAK_RE.sub("", text or "")
    s = re.sub(r"\(\s*[/,&\-\s]*\)", "", s)
    return re.sub(r"\s{2,}", " ", s).strip()


def make_id(url: str, title: str) -> str:
    return hashlib.sha256(f"{url.strip()}|{title.strip()}".encode("utf-8")).hexdigest()[:16]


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
        pass
    for fmt in ("%Y-%m-%d", "%d %B %Y", "%B %d, %Y", "%d.%m.%Y"):
        try:
            return datetime.strptime(raw, fmt).replace(tzinfo=timezone.utc)
        except ValueError:
            continue
    return None


def fetch_bytes(url: str, accept: str = "*/*", retries: int = 2) -> bytes:
    last_exc = None
    ctx = ssl.create_default_context()
    for attempt in range(retries):
        try:
            req = urllib.request.Request(
                url,
                headers={
                    "User-Agent": USER_AGENT,
                    "Accept": accept,
                    "Accept-Language": "en-US,en;q=0.9,tr;q=0.8",
                },
            )
            with urllib.request.urlopen(req, timeout=TIMEOUT_SEC, context=ctx) as resp:
                return resp.read()
        except Exception as exc:
            last_exc = exc
            if attempt + 1 < retries:
                time.sleep(0.6 * (attempt + 1))
    raise last_exc


def detect_corridors(text: str) -> list[str]:
    low = (text or "").lower()
    hits = [name for name, kws in CORRIDORS.items() if any(k in low for k in kws)]
    return hits or ["Küresel Genel"]


def parse_rss_or_atom(raw_bytes: bytes, now_utc: datetime, cutoff: datetime) -> list[dict]:
    root = ET.fromstring(raw_bytes)
    atom_ns = "{http://www.w3.org/2005/Atom}"
    dc_ns = "{http://purl.org/dc/elements/1.1/}"
    content_ns = "{http://purl.org/rss/1.0/modules/content/}"
    out = []

    rss_items = root.findall(".//item")
    if rss_items:
        for e in rss_items[:20]:
            title = clean_text(e.findtext("title") or "")
            link = clean_text(e.findtext("link") or "")
            pub = parse_dt(e.findtext("pubDate") or e.findtext(f"{dc_ns}date") or "")
            desc = clean_text(e.findtext("description") or e.findtext(f"{content_ns}encoded") or "")
            if not title or not link:
                continue
            if pub and pub < cutoff:
                continue
            out.append({
                "title": title,
                "link": link,
                "summary": (desc or title)[:500],
                "publishedAt": (pub or now_utc).isoformat(),
            })
        return out

    for e in root.findall(f".//{atom_ns}entry")[:20]:
        title = clean_text(e.findtext(f"{atom_ns}title") or "")
        le = e.find(f"{atom_ns}link[@rel='alternate']") or e.find(f"{atom_ns}link")
        link = clean_text(le.attrib.get("href", "") if le is not None else "")
        pub = parse_dt(e.findtext(f"{atom_ns}updated") or e.findtext(f"{atom_ns}published") or "")
        desc = clean_text(e.findtext(f"{atom_ns}summary") or e.findtext(f"{atom_ns}content") or "")
        if not title or not link:
            continue
        if pub and pub < cutoff:
            continue
        out.append({
            "title": title,
            "link": link,
            "summary": (desc or title)[:500],
            "publishedAt": (pub or now_utc).isoformat(),
        })
    return out


class LinkExtractor(HTMLParser):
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
            text = re.sub(r"\s+", " ", "".join(self._buf)).strip()
            if len(text) >= 14:
                self.links.append((self._href, text))
            self._in_a = False


class GitHubTrendingParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_article = False
        self.in_h2 = False
        self.in_p = False
        self.cur = {}
        self.repos = []

    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        cls = d.get("class") or ""
        if tag == "article" and "Box-row" in cls:
            self.in_article = True
            self.cur = {"path": "", "description": ""}
        elif self.in_article and tag == "h2":
            self.in_h2 = True
        elif self.in_h2 and tag == "a":
            href = (d.get("href") or "").strip()
            if href.startswith("/"):
                self.cur["path"] = href
        elif self.in_article and tag == "p":
            self.in_p = True

    def handle_endtag(self, tag):
        if tag == "article" and self.in_article:
            self.in_article = False
            if self.cur.get("path"):
                self.repos.append(self.cur)
        elif tag == "h2" and self.in_h2:
            self.in_h2 = False
        elif tag == "p" and self.in_p:
            self.in_p = False

    def handle_data(self, data):
        if self.in_p:
            t = re.sub(r"\s+", " ", data).strip()
            if t:
                self.cur["description"] = f"{self.cur.get('description', '')} {t}".strip()


# ---------------------------------------------------------------------------
# 5 Kamusal Katman + 1 İzole Özel Katman Görevleri
# ---------------------------------------------------------------------------
def build_public_jobs() -> list[dict]:
    tr_query = urllib.parse.quote(
        '("Gümrükler Muhafaza" OR "Mersin Limanı" OR Kapıkule OR Habur OR MASAK) '
        '(kokain OR uyuşturucu OR metamfetamin OR aklama OR "el konuldu") when:7d'
    )
    fatf_query = urllib.parse.quote(
        '(site:fatf-gafi.org OR site:unodc.org OR site:imf.org OR "AMLA" OR "FINTRAC") '
        '(sanctions OR laundering OR AML OR crypto OR DSRB) when:14d'
    )
    shadow_query = urllib.parse.quote(
        '("shadow fleet" OR "sanctioned tanker" OR "Whale Alert" USDT OR "Bitfinex" USDT) when:7d'
    )
    ofac_fallback_q = urllib.parse.quote(
        '(site:ofac.treasury.gov OR site:fincen.gov OR site:eppo.europa.eu OR site:masak.hmb.gov.tr) '
        '(sanctions OR seizure OR laundering OR freeze OR yaptırım OR dondurma) when:14d'
    )
    return [
        # Katman A: Türkiye & Organize Suç
        {"layer": "A", "kind": "rss", "name": "OCCRP", "category": "Organize Suç · OCCRP",
         "url": "https://www.occrp.org/en/feed", "filter": "A"},
        {"layer": "A", "kind": "rss", "name": "GI-TOC", "category": "Sınıraşan Suç · GI-TOC",
         "url": "https://globalinitiative.net/feed/", "filter": "A"},
        {"layer": "A", "kind": "rss", "name": "InSight Crime", "category": "Narkotrafik · InSight Crime",
         "url": "https://insightcrime.org/feed/", "filter": "A"},
        {"layer": "A", "kind": "rss", "name": "TR Gümrük & MASAK", "category": "Türkiye Hattı · Gümrük & Narkotik",
         "url": f"https://news.google.com/rss/search?q={tr_query}&hl=tr&gl=TR&ceid=TR:tr", "filter": "A"},
        {"layer": "A", "kind": "rss", "name": "US DEA/OFAC/DOJ", "category": "ABD Kolluk & Yaptırım",
         "url": "https://news.google.com/rss/search?q=(site:dea.gov+OR+site:ofac.treasury.gov+OR+site:fincen.gov+OR+site:justice.gov)+(seizure+OR+sanctions+OR+cocaine+OR+laundering)+when:7d&hl=en-US&gl=US&ceid=US:en",
         "filter": "A"},

        # Katman B: Latin Amerika – Avrupa – Balkan Koridorları
        {"layer": "B", "kind": "rss", "name": "Eurojust", "category": "Avrupa Koridoru · Eurojust",
         "url": "https://www.eurojust.europa.eu/rss/press-releases.xml", "filter": "B"},
        {"layer": "B", "kind": "rss", "name": "Europol", "category": "Avrupa Koridoru · Europol",
         "url": "https://www.europol.europa.eu/rss.xml",
         "fallback_url": "https://www.europol.europa.eu/cms/api/rss/news", "filter": "B"},
        {"layer": "B", "kind": "rss", "name": "Rio Times", "category": "Latin Amerika · Rio Times",
         "url": "https://www.riotimesonline.com/feed/", "filter": "B"},
        {"layer": "B", "kind": "rss", "name": "ES/PT Kolluk", "category": "İberya Liman Hattı · ES/PT",
         "url": "https://news.google.com/rss/search?q=(site:policia.es+OR+site:policiajudiciaria.pt)+(cocaina+OR+narcotrafico+OR+blanqueo+OR+droga)+when:14d&hl=es&gl=ES&ceid=ES:es",
         "filter": "B"},

        # Katman C: Resmi Mali Yaptırım & El Koyma (Fallback Zırhlı)
        {"layer": "C", "kind": "rss", "name": "UK OFSI Atom", "category": "Mali Yaptırım · UK OFSI",
         "url": "https://www.gov.uk/government/organisations/office-of-financial-sanctions-implementation.atom",
         "filter": "none"},
        {"layer": "C", "kind": "html_links", "name": "US CBP El Koyma", "category": "Gümrük & El Koyma · US CBP",
         "url": "https://www.cbp.gov/newsroom/media-releases/all", "base_url": "https://www.cbp.gov",
         "link_filter": r"/newsroom/(local|national)-media-release/", "filter": "C"},
        {"layer": "C", "kind": "rss", "name": "OFAC/FinCEN/EPPO/MASAK", "category": "Mali Yaptırım · OFAC/EPPO/MASAK",
         "url": f"https://news.google.com/rss/search?q={ofac_fallback_q}&hl=en-US&gl=US&ceid=US:en", "filter": "C"},

        # Katman D: Makro API (WB/IMF) + FATF + Gölge Filo / Dijital Havala
        {"layer": "D", "kind": "wb_api", "name": "World Bank WDI", "category": "Makro Kırılganlık · World Bank API",
         "url": f"https://api.worldbank.org/v2/country/{';'.join(DSRB9)}/indicator/NY.GDP.MKTP.KD.ZG?format=json&per_page=60&mrv=2"},
        {"layer": "D", "kind": "imf_api", "name": "IMF DataMapper", "category": "Makro Kırılganlık · IMF API",
         "url": f"https://www.imf.org/external/datamapper/api/v1/GGXWDG_NGDP/{'/'.join(DSRB9)}"},
        {"layer": "D", "kind": "rss", "name": "FATF/UNODC/AMLA", "category": "Regülasyon · FATF & AMLA",
         "url": f"https://news.google.com/rss/search?q={fatf_query}&hl=en-US&gl=US&ceid=US:en", "filter": "none"},
        {"layer": "D", "kind": "rss", "name": "Gölge Filo & USDT", "category": "Gölge Filo & Dijital Havala",
         "url": f"https://news.google.com/rss/search?q={shadow_query}&hl=en-US&gl=US&ceid=US:en", "filter": "none"},

        # Katman E: Kurumsal OSINT & OpenSky Canlı Hava Koridoru
        {"layer": "E", "kind": "opensky", "name": "OpenSky ADS-B", "category": "Hava Koridoru · OpenSky ADS-B",
         "url": "https://opensky-network.org/api/states/all?lamin=35.5&lomin=25.5&lamax=42.5&lomax=45.0"},
        {"layer": "E", "kind": "opensanctions", "name": "OpenSanctions PEP", "category": "Kurumsal OSINT · OpenSanctions",
         "url": "https://www.opensanctions.org/datasets/default/"},
        {"layer": "E", "kind": "opensanctions", "name": "ICIJ OffshoreLeaks", "category": "Kurumsal OSINT · ICIJ",
         "url": "https://www.opensanctions.org/datasets/icij_offshoreleaks/"},
    ]


def execute_public_job(job: dict, now_utc: datetime, cutoff: datetime) -> dict:
    """Tek bir kamusal sensör işini çalıştırır; hata olursa güvenli rapor döner."""
    layer = job["layer"]
    name = job["name"]
    kind = job["kind"]
    items = []
    metrics = {}
    error = None

    try:
        if kind == "rss":
            try:
                raw = fetch_bytes(job["url"], accept="application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9,*/*;q=0.8")
            except Exception:
                if job.get("fallback_url"):
                    raw = fetch_bytes(job["fallback_url"], accept="application/rss+xml, application/atom+xml, text/xml,*/*")
                else:
                    raise
            entries = parse_rss_or_atom(raw, now_utc, cutoff)
            flt = job.get("filter", "none")
            for e in entries:
                hay = f"{e['title']} {e['summary']}"
                if flt == "A" and not MODUL_A_KEYWORDS.search(hay):
                    continue
                if flt == "B" and not any(k in hay.lower() for k in MODUL_B_KEYWORDS):
                    continue
                if flt == "C" and not MODUL_C_KEYWORDS.search(hay):
                    continue
                items.append({
                    "id": make_id(e["link"], e["title"]),
                    "layer": layer,
                    "sourceName": name,
                    "category": job["category"],
                    "publishedAt": e["publishedAt"],
                    "title": e["title"],
                    "summary": e["summary"],
                    "sources": [e["link"]],
                })

        elif kind == "html_links":
            body = fetch_bytes(job["url"], accept="text/html,*/*;q=0.8").decode("utf-8", errors="replace")
            parser = LinkExtractor()
            parser.feed(body)
            link_re = re.compile(job["link_filter"], re.IGNORECASE)
            seen_local = set()
            for href, text in parser.links:
                if not link_re.search(href):
                    continue
                full_url = urllib.parse.urljoin(job["base_url"], href)
                iid = make_id(full_url, text)
                if iid in seen_local:
                    continue
                seen_local.add(iid)
                if not MODUL_C_KEYWORDS.search(f"{href} {text}"):
                    continue
                items.append({
                    "id": iid,
                    "layer": layer,
                    "sourceName": name,
                    "category": job["category"],
                    "publishedAt": now_utc.isoformat(),
                    "title": text,
                    "summary": f"{name}: {text}",
                    "sources": [full_url],
                })
                if len(items) >= 6:
                    break

        elif kind == "wb_api":
            wb_data = json.loads(fetch_bytes(job["url"]).decode("utf-8", errors="replace"))
            if isinstance(wb_data, list) and len(wb_data) > 1 and isinstance(wb_data[1], list):
                latest = {}
                for row in wb_data[1]:
                    iso3 = row.get("countryiso3code")
                    val = row.get("value")
                    yr = row.get("date")
                    if iso3 and val is not None and iso3 not in latest:
                        latest[iso3] = f"{iso3} ({yr}): {round(float(val), 2)}%"
                if latest:
                    last_upd = wb_data[0].get("lastupdated", now_utc.strftime("%Y-%m-%d")) if isinstance(wb_data[0], dict) else ""
                    title = f"World Bank WDI Resmi Makro Kesit ({last_upd}): 9 Ülke Reel GSYH Büyümesi"
                    items.append({
                        "id": make_id(job["url"], title),
                        "layer": layer,
                        "sourceName": name,
                        "category": job["category"],
                        "publishedAt": now_utc.isoformat(),
                        "title": title,
                        "summary": "; ".join(sorted(latest.values())),
                        "sources": [job["url"]],
                    })
                    metrics["wb_countries"] = len(latest)

        elif kind == "imf_api":
            imf_data = json.loads(fetch_bytes(job["url"]).decode("utf-8", errors="replace"))
            series = imf_data.get("values", {}).get("GGXWDG_NGDP", {})
            latest_debt = {}
            for iso3 in DSRB9:
                c_map = series.get(iso3, {})
                if c_map:
                    yrs = sorted(c_map.keys())
                    pick_yr = "2026" if "2026" in c_map else yrs[-1]
                    latest_debt[iso3] = f"{iso3} ({pick_yr}): %{round(float(c_map[pick_yr]), 1)}"
            if latest_debt:
                title = "IMF DataMapper Resmi Kamu Borcu / GSYH Kesiti (9 Ülke)"
                items.append({
                    "id": make_id(job["url"], title),
                    "layer": layer,
                    "sourceName": name,
                    "category": job["category"],
                    "publishedAt": now_utc.isoformat(),
                    "title": title,
                    "summary": "; ".join(sorted(latest_debt.values())),
                    "sources": [job["url"]],
                })
                metrics["imf_countries"] = len(latest_debt)

        elif kind == "opensky":
            data = json.loads(fetch_bytes(job["url"], accept="application/json").decode("utf-8", errors="replace"))
            states = data.get("states") or []
            pub_dt = datetime.fromtimestamp(int(data.get("time") or now_utc.timestamp()), tz=timezone.utc)
            callsigns = [str(s[1]).strip() for s in states[:8] if len(s) > 1 and s[1] and str(s[1]).strip()]
            metrics["opensky_aircraft_count"] = len(states)
            title = f"OpenSky ADS-B Türkiye / Doğu Akdeniz Hava Koridoru ({pub_dt.strftime('%Y-%m-%d %H:%M UTC')})"
            summary = f"Türkiye ve Doğu Akdeniz hava sahasında {len(states)} aktif transponder sinyali tespit edildi. Örnek çağrı kodları: {', '.join(callsigns) or 'Yok'}."
            items.append({
                "id": make_id(job["url"], title),
                "layer": layer,
                "sourceName": name,
                "category": job["category"],
                "publishedAt": pub_dt.isoformat(),
                "title": title,
                "summary": summary,
                "sources": ["https://opensky-network.org"],
            })

        elif kind == "opensanctions":
            body = fetch_bytes(job["url"], accept="text/html,*/*").decode("utf-8", errors="replace")
            dm = re.search(r"(\d{4}-\d{2}-\d{2})", body)
            date_str = dm.group(1) if dm else now_utc.strftime("%Y-%m-%d")
            metrics[f"dataset_date_{name}"] = date_str
            title = f"{name} Açık Veri Seti Güncelleme Durumu ({date_str})"
            summary = f"{name} küresel yaptırım ve siyasi nüfuz veri seti aktif erişilebilir durumda (tespit edilen sürüm tarihi: {date_str})."
            items.append({
                "id": make_id(job["url"], title),
                "layer": layer,
                "sourceName": name,
                "category": job["category"],
                "publishedAt": now_utc.isoformat(),
                "title": title,
                "summary": summary,
                "sources": [job["url"]],
            })

    except Exception as exc:
        error = f"{type(exc).__name__}: {exc}"

    return {"name": name, "layer": layer, "items": items, "metrics": metrics, "error": error}


def run_private_sensors(now_utc: datetime, private_dir: Path) -> dict:
    """
    İZOLASYON KURALI:
    T.C. Sayıştay + GitHub Trend sensörleri YALNIZCA repo dışı `private_dir` altına yazar.
    Kamusal feed.json ve git reposu ile HİÇBİR bağlantısı yoktur.
    """
    private_dir.mkdir(parents=True, exist_ok=True)
    summary = {"sayistay_count": 0, "github_count": 0, "errors": []}

    # 1) T.C. Sayıştay (PRIVATE-ONLY)
    sayistay_urls = [
        ("sayistay_tum_raporlar", "https://www.sayistay.gov.tr/reports"),
        ("sayistay_dis_denetim", "https://www.sayistay.gov.tr/reports/category/12-dis-denetim-genel-degerlendirme-raporlari"),
        ("sayistay_diger_raporlar", "https://www.sayistay.gov.tr/reports/category/15-diger-raporlar"),
    ]
    sayistay_items = []
    seen = set()
    anchor_re = re.compile(r'<a\s+[^>]*href=["\']([^"\']+)["\'][^>]*>(.*?)</a>', re.I | re.S)
    for cat, url in sayistay_urls:
        try:
            body = fetch_bytes(url, accept="text/html,*/*").decode("utf-8", errors="replace")
            cnt = 0
            for href, inner in anchor_re.findall(body):
                title = clean_text(inner)
                if len(title) < 6:
                    continue
                full_url = urllib.parse.urljoin(url, href.strip())
                parsed = urllib.parse.urlparse(full_url)
                if "sayistay.gov.tr" not in parsed.netloc:
                    continue
                if not (re.match(r"^/reports/[A-Za-z0-9_-]+-", parsed.path) or parsed.path.lower().endswith(".pdf")):
                    continue
                iid = make_id(full_url, title)
                if iid in seen:
                    continue
                seen.add(iid)
                sayistay_items.append({
                    "id": iid,
                    "privateOnly": True,
                    "category": cat,
                    "publishedAt": now_utc.isoformat(),
                    "title": title,
                    "sources": [full_url],
                })
                cnt += 1
                if cnt >= 15:
                    break
            time.sleep(0.5)
        except Exception as exc:
            summary["errors"].append(f"Sayistay({cat}): {type(exc).__name__}")
    (private_dir / "sayistay_private_latest.json").write_text(
        json.dumps({"visibility": "PRIVATE", "generated_utc": now_utc.isoformat(), "items": sayistay_items}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    summary["sayistay_count"] = len(sayistay_items)

    # 2) GitHub Trending & Agent Architecture Search (PRIVATE-ONLY)
    gh_items = []
    gh_seen = set()
    for cat, url in [
        ("github_trending_all", "https://github.com/trending?since=daily"),
        ("github_trending_python", "https://github.com/trending/python?since=daily"),
        ("github_trending_typescript", "https://github.com/trending/typescript?since=daily"),
    ]:
        try:
            body = fetch_bytes(url, accept="text/html").decode("utf-8", errors="replace")
            p = GitHubTrendingParser()
            p.feed(body)
            for repo in p.repos:
                repo_url = f"https://github.com{repo['path']}"
                title = repo["path"].lstrip("/")
                desc = repo.get("description") or ""
                if not any(k in f"{title} {desc}".lower() for k in GITHUB_KEYWORDS):
                    continue
                iid = make_id(repo_url, title)
                if iid in gh_seen:
                    continue
                gh_seen.add(iid)
                gh_items.append({
                    "id": iid,
                    "privateOnly": True,
                    "category": cat,
                    "publishedAt": now_utc.isoformat(),
                    "title": title,
                    "summary": desc,
                    "sources": [repo_url],
                })
            time.sleep(0.5)
        except Exception as exc:
            summary["errors"].append(f"GitHub({cat}): {type(exc).__name__}")

    try:
        api_url = "https://api.github.com/search/repositories?q=agent+memory+OR+reflection+OR+self-healing+OR+sycophancy&sort=updated&order=desc&per_page=20"
        payload = json.loads(fetch_bytes(api_url, accept="application/vnd.github+json").decode("utf-8", errors="replace"))
        cutoff_48h = now_utc - timedelta(hours=48)
        for repo in payload.get("items", []):
            repo_url = repo.get("html_url", "")
            title = repo.get("full_name", "")
            upd = parse_dt(repo.get("updated_at") or repo.get("pushed_at") or "")
            if not repo_url or not title or (upd and upd < cutoff_48h):
                continue
            iid = make_id(repo_url, title)
            if iid in gh_seen:
                continue
            gh_seen.add(iid)
            stars = repo.get("stargazers_count", 0)
            gh_items.append({
                "id": iid,
                "privateOnly": True,
                "category": "github_search_agent_memory",
                "stars": stars,
                "publishedAt": (upd or now_utc).isoformat(),
                "title": f"{title} (★{stars})",
                "summary": repo.get("description") or "",
                "sources": [repo_url],
            })
    except Exception as exc:
        summary["errors"].append(f"GitHub(API): {type(exc).__name__}")

    (private_dir / "github_private_latest.json").write_text(
        json.dumps({"visibility": "PRIVATE", "generated_utc": now_utc.isoformat(), "items": gh_items}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    summary["github_count"] = len(gh_items)
    return summary


# ---------------------------------------------------------------------------
# Kalıcı SQLite Durum & Delta Hafızası
# ---------------------------------------------------------------------------
def init_state_db(db_path: Path) -> sqlite3.Connection:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path))
    conn.execute("""
        CREATE TABLE IF NOT EXISTS seen_signals (
            uid TEXT PRIMARY KEY,
            first_seen_utc TEXT NOT NULL,
            last_seen_utc TEXT NOT NULL,
            layer TEXT NOT NULL,
            title TEXT NOT NULL
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS metric_snapshots (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            recorded_utc TEXT NOT NULL,
            metric_key TEXT NOT NULL,
            metric_val TEXT NOT NULL
        )
    """)
    conn.commit()
    return conn


def get_prev_metric(conn: sqlite3.Connection, key: str):
    row = conn.execute(
        "SELECT metric_val FROM metric_snapshots WHERE metric_key = ? ORDER BY id DESC LIMIT 1",
        (key,),
    ).fetchone()
    return row[0] if row else None


def save_metric(conn: sqlite3.Connection, now_iso: str, key: str, val):
    conn.execute(
        "INSERT INTO metric_snapshots (recorded_utc, metric_key, metric_val) VALUES (?, ?, ?)",
        (now_iso, key, str(val)),
    )


# ---------------------------------------------------------------------------
# Ana Füzyon Orkestratörü
# ---------------------------------------------------------------------------
def run_fusion(push: bool = False, with_private: bool = False, private_dir: Path = DEFAULT_PRIVATE_DIR):
    t0 = time.monotonic()
    now_utc = datetime.now(timezone.utc)
    now_tsi = now_utc + timedelta(hours=3)
    now_iso = now_utc.strftime("%Y-%m-%dT%H:%M:%SZ")
    cutoff = now_utc - timedelta(hours=WINDOW_HOURS)

    jobs = build_public_jobs()
    results = []
    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as ex:
        futs = [ex.submit(execute_public_job, j, now_utc, cutoff) for j in jobs]
        for fut in as_completed(futs):
            results.append(fut.result())

    raw_items = []
    source_health = {}
    all_metrics = {}
    errors = []
    for r in results:
        source_health[r["name"]] = len(r["items"]) if not r["error"] else f"ERR"
        if r["error"]:
            errors.append({"source": r["name"], "error": r["error"]})
        raw_items.extend(r["items"])
        all_metrics.update(r["metrics"])

    # SQLite Durum & Delta Kontrolü
    state_db = private_dir / "multilayer_state.sqlite"
    conn = init_state_db(state_db)

    # OpenSky delta hesaplama (yalnızca gerçek önceki ölçüm varsa)
    opensky_now = all_metrics.get("opensky_aircraft_count")
    opensky_prev_raw = get_prev_metric(conn, "opensky_aircraft_count")
    opensky_delta = None
    if opensky_now is not None:
        if opensky_prev_raw is not None:
            try:
                opensky_delta = int(opensky_now) - int(opensky_prev_raw)
            except ValueError:
                opensky_delta = None
        save_metric(conn, now_iso, "opensky_aircraft_count", opensky_now)

    # Tekilleştirme + Sıfır Sızıntı Temizliği + Koridor Yakınsaması
    dedup = {}
    new_count = 0
    corridor_layers = defaultdict(set)
    corridor_counts = Counter()
    layer_counts = Counter()

    for it in raw_items:
        clean_title = scrub_public(it["title"])[:160]
        clean_summary = scrub_public(it["summary"])[:1200]
        clean_cat = scrub_public(it["category"])[:80] or "Canlı Sinyal"
        if not clean_title:
            continue

        # Başlık bazlı normalize tekilleştirme
        norm_key = re.sub(r"\W+", "", clean_title.lower())[:64]
        if norm_key in dedup:
            # Aynı haber başka kaynaktan geldiyse kaynağı ve katmanı ekle
            for s in it.get("sources", []):
                if s not in dedup[norm_key]["sources"]:
                    dedup[norm_key]["sources"].append(s)
            dedup[norm_key]["_layers"].add(it["layer"])
            continue

        uid = it["id"]
        is_new = conn.execute("SELECT 1 FROM seen_signals WHERE uid = ?", (uid,)).fetchone() is None
        if is_new:
            new_count += 1
            conn.execute(
                "INSERT OR IGNORE INTO seen_signals VALUES (?, ?, ?, ?, ?)",
                (uid, now_iso, now_iso, it["layer"], clean_title),
            )
        else:
            conn.execute("UPDATE seen_signals SET last_seen_utc = ? WHERE uid = ?", (now_iso, uid))

        corrs = detect_corridors(f"{clean_title} {clean_summary}")
        for c in corrs:
            corridor_layers[c].add(it["layer"])
            corridor_counts[c] += 1
        layer_counts[it["layer"]] += 1

        # OpenSky özetine gerçek delta ekle (eğer önceki ölçüm varsa)
        if it.get("sourceName") == "OpenSky ADS-B" and opensky_delta is not None:
            sign = "+" if opensky_delta >= 0 else ""
            clean_summary += f" (Önceki taramaya göre değişim: {sign}{opensky_delta} uçak.)"

        dedup[norm_key] = {
            "id": uid,
            "publishedAt": it["publishedAt"],
            "category": clean_cat,
            "title": clean_title,
            "summary": clean_summary,
            "sources": list(it.get("sources", []))[:6],
            "corridors": corrs,
            "isNew": is_new,
            "_layers": {it["layer"]},
            "_priority": 1 if it["layer"] in ("C", "D", "E") else 0,
        }

    conn.commit()

    # Çapraz-Katman Koridor Yakınsaması (gerçek katman sayısı >= 2 olanlar üstte)
    convergence_list = []
    for corr_name, cnt in corridor_counts.most_common():
        if corr_name == "Küresel Genel":
            continue
        layers_sorted = sorted(corridor_layers[corr_name])
        convergence_list.append({
            "corridor": corr_name,
            "signalCount": cnt,
            "independentLayers": len(layers_sorted),
            "layers": layers_sorted,
        })
    convergence_list.sort(key=lambda x: (x["independentLayers"], x["signalCount"]), reverse=True)

    # Kamusal akış için dengeli katman seçimi (global spor/gürültü kalkanı dahil)
    global_noise_re = re.compile(
        r"(voleybol|volley\b|mağlup\s+etti|galip\s+geldi|basketbol|futbol|süper\s+lig|"
        r"şampiyonlar\s+ligi|kupa\s+maçı|voleybol\s+federasyonu|basketbol\s+federasyonu|"
        r"missing\s+\d+-year-old|missing\s+child|meat\s+cartel|school\s+shooter|"
        r"returned\s+guns|opposition\s+leader|sentenced\s+to\s+\d+\s+years|"
        r"hazardous\s+waste\s+trafficking)",
        re.IGNORECASE,
    )
    all_cleaned = [
        v for v in dedup.values()
        if not global_noise_re.search(f"{v.get('title', '')} {v.get('summary', '')}")
    ]
    all_cleaned.sort(
        key=lambda x: (
            len(x["_layers"]),
            1 if x["isNew"] else 0,
            x["publishedAt"],
        ),
        reverse=True,
    )

    selected = []
    per_layer_quota = Counter()
    # İlk turda her katmandan (A, B, C, D, E) dengeli temsil al (en fazla 6'şar)
    for it in all_cleaned:
        main_layer = sorted(it["_layers"])[0]
        if per_layer_quota[main_layer] < 6:
            selected.append(it)
            per_layer_quota[main_layer] += 1
        if len(selected) >= MAX_PUBLIC_ITEMS:
            break
    # Kalan kontenjanı en taze diğer sinyallerle doldur
    selected_ids = {x["id"] for x in selected}
    for it in all_cleaned:
        if len(selected) >= MAX_PUBLIC_ITEMS:
            break
        if it["id"] not in selected_ids:
            selected.append(it)
            selected_ids.add(it["id"])

    selected.sort(key=lambda x: x["publishedAt"], reverse=True)
    public_items = []
    for it in selected:
        public_items.append({
            "id": it["id"],
            "publishedAt": it["publishedAt"],
            "category": it["category"],
            "title": it["title"],
            "summary": it["summary"],
            "sources": it["sources"],
            "corridors": it["corridors"],
            "isNew": it["isNew"],
            "layerCount": len(it["_layers"]),
            "sourceOrigin": "fusion",
        })

    # #8 MV3 Relay sinyallerini koru (son 72 saatlik manuel/tarayıcı aktarımları asla ezilmez)
    relay_preserved = 0
    if FEED_FILE.is_file():
        try:
            prev_feed = json.loads(FEED_FILE.read_text(encoding="utf-8"))
            cutoff_relay = now_utc - timedelta(hours=72)
            seen_pub_ids = {x["id"] for x in public_items}
            seen_pub_titles = {x["title"].lower() for x in public_items}
            for old_it in prev_feed.get("items", []):
                if old_it.get("sourceOrigin") != "relay":
                    continue
                oid = old_it.get("id", "")
                otitle = (old_it.get("title") or "").strip()
                if not oid or oid in seen_pub_ids or otitle.lower() in seen_pub_titles:
                    continue
                pub_dt = parse_date_utc(old_it.get("publishedAt", ""))
                if pub_dt and pub_dt < cutoff_relay:
                    continue
                # Yeniden sıfır-sızıntı temizliğinden geçir
                clean_old = {
                    "id": oid,
                    "publishedAt": old_it.get("publishedAt", now_iso),
                    "category": scrub_public(old_it.get("category", "Canlı Sinyal"))[:80] or "Canlı Sinyal",
                    "title": scrub_public(otitle)[:140],
                    "summary": scrub_public(old_it.get("summary", ""))[:1600],
                    "sources": [u for u in (old_it.get("sources") or []) if isinstance(u, str) and u.startswith("http")][:8],
                    "corridors": old_it.get("corridors") or [],
                    "isNew": False,
                    "layerCount": 1,
                    "sourceOrigin": "relay",
                }
                if clean_old["title"] and clean_old["summary"]:
                    public_items.insert(0, clean_old)
                    seen_pub_ids.add(oid)
                    seen_pub_titles.add(clean_old["title"].lower())
                    relay_preserved += 1
        except Exception as exc:
            errors.append({"source": "relay_preserve", "error": str(exc)[:120]})

    public_items = public_items[:30]

    # #4 Özel Narkotrafik & AML Radarı için canlı doğrulanmış JSON dilimi üret (public/data/narkotrafik-live.json)
    narko_noise_re = re.compile(
        r"(missing\s+\d+-year-old|missing\s+child|opposition\s+leader|sentenced\s+to\s+\d+\s+years|"
        r"meat\s+cartel|school\s+shooter|returned\s+guns|hazardous\s+waste\s+trafficking)",
        re.IGNORECASE,
    )
    narko_live_events = []
    for it in all_cleaned:
        blob = f"{it['title']} {it['summary']} {it['category']}".lower()
        if narko_noise_re.search(blob):
            continue
        if not re.search(
            r"(cocaine|kokain|heroin|eroin|meth|metamfetamin|fentanyl|captagon|narcot|uyuşturucu|"
            r"seiz|yakala|ele geçir|launder|kara para|sanction|yaptırım|ofac|europol|eurojust|"
            r"gümrük|muhafaza|cartel|kartel|smuggl|kaçakçılık|forfeit|el koyma|masak|ofsi)",
            blob,
        ):
            continue
        src_url = (it.get("sources") or [""])[0]
        if not src_url.startswith("http"):
            continue
        is_official = any(
            dom in src_url.lower()
            for dom in (".gov", ".europa.eu", ".gob.", "unodc.org", "fatf-gafi.org", "policia", "gov.uk", "canada.ca")
        )
        cat_code = "YAKALAMA"
        if re.search(r"(sanction|yaptırım|ofac|ofsi|fincen)", blob):
            cat_code = "YAPTIRIM"
        elif re.search(r"(launder|kara para|masak|forfeit|el koyma|mal varlığı|crypto|usdt|hawala)", blob):
            cat_code = "KARA_PARA"
        elif re.search(r"(corridor|koridor|route|rota|container|konteyner|port|liman)", blob):
            cat_code = "ROTA"

        is_tur = bool(re.search(r"(türkiye|turkey|mersin|istanbul|kapıkule|gürbulak|ambarlı|masak|ticaret\.gov\.tr|egm\.gov\.tr)", blob))
        narko_live_events.append({
            "date": (it["publishedAt"] or now_iso)[:10],
            "verification": "RESMI_KURUM" if is_official else "BAGIMSIZ_ARASTIRMA",
            "agency": scrub_public(it["category"])[:80] or "Birincil Kaynak",
            "category": cat_code,
            "substance_or_asset": "Birincil bültende kayıtlı (bkz. özet/URL)",
            "route": {
                "origin": "VERİ YOK / DOĞRULANAMADI",
                "transit": it.get("corridors") or [],
                "destination": "Türkiye" if is_tur else "Avrupa / Uluslararası",
            },
            "country": "Türkiye" if is_tur else "Uluslararası",
            "iso3": "TUR" if is_tur else "INT",
            "network_or_method": ", ".join(it.get("corridors") or ["Açık Kaynak Doğrulaması"]),
            "title": it["title"][:160],
            "summary": it["summary"][:420],
            "sourceName": scrub_public(it["category"])[:80],
            "sourceUrl": src_url,
        })
        if len(narko_live_events) >= 12:
            break

    narko_payload = {
        "updatedAt": now_iso,
        "updatedAtTsi": now_tsi.strftime("%d.%m.%Y %H:%M UTC+3"),
        "count": len(narko_live_events),
        "events": narko_live_events,
    }
    narko_serialized = json.dumps(narko_payload, ensure_ascii=False, indent=2) + "\n"
    if LEAK_RE.findall(narko_serialized):
        conn.close()
        print("[VETO] ZERO-LEAK BREACH IN NARKO_LIVE — YAYIN DURDURULDU!", file=sys.stderr)
        sys.exit(2)

    active_sources = sum(1 for v in source_health.values() if isinstance(v, int) and v > 0)
    elapsed_sec = round(time.monotonic() - t0, 2)

    payload = {
        "updatedAt": now_iso,
        "updatedAtTsi": now_tsi.strftime("%d.%m.%Y %H:%M UTC+3"),
        "scheduleTsi": "Her gün 09:00 ve 21:00 TSİ (06:00 & 18:00 UTC)",
        "fusionMeta": {
            "totalScanned": len(raw_items),
            "uniqueSignals": len(dedup),
            "publishedItems": len(public_items),
            "newSinceLastRun": new_count,
            "activeSources": active_sources,
            "totalSources": len(jobs),
            "elapsedSec": elapsed_sec,
            "openskyAircraft": opensky_now,
            "openskyDelta": opensky_delta,
            "layerCounts": dict(sorted(layer_counts.items())),
            "corridorConvergence": convergence_list[:6],
        },
        "items": public_items,
    }

    # --- STOA KURULU VETO MEKANİZMASI (DEVRE KESİCİ) ---
    serialized = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    leaks = LEAK_RE.findall(serialized)
    if leaks:
        conn.close()
        print(f"[VETO] ZERO-LEAK BREACH DETECTED: {set(leaks)} — YAYIN DURDURULDU!", file=sys.stderr)
        sys.exit(2)
    if "privateOnly" in serialized or "sayistay" in serialized.lower():
        conn.close()
        print("[VETO] PRIVATE DATA ISOLATION BREACH DETECTED — YAYIN DURDURULDU!", file=sys.stderr)
        sys.exit(3)

    FEED_FILE.parent.mkdir(parents=True, exist_ok=True)
    FEED_FILE.write_text(serialized, encoding="utf-8")
    NARKO_LIVE_FILE.parent.mkdir(parents=True, exist_ok=True)
    NARKO_LIVE_FILE.write_text(narko_serialized, encoding="utf-8")
    save_metric(conn, now_iso, "unique_signals", len(dedup))
    conn.commit()
    conn.close()

    # #2 Okur DZV indeksini otomatik senkronize et
    if BUILD_INDEX_SCRIPT.is_file():
        try:
            subprocess.run([sys.executable, str(BUILD_INDEX_SCRIPT)], check=True)
        except Exception as exc:
            print(f"[WARN] build_published_index sync failed: {exc}", file=sys.stderr)

    # İzole Özel Katman (yalnızca --with-private verildiğinde ve repo dışına)
    priv_report = None
    if with_private:
        priv_report = run_private_sensors(now_utc, private_dir)

    print(
        f"[OK] MULTILAYER_FUSION | SCANNED={len(raw_items)} UNIQUE={len(dedup)} "
        f"PUBLISHED={len(public_items)} (RELAY_PRESERVED={relay_preserved}) NARKO_LIVE={len(narko_live_events)} "
        f"NEW={new_count} SOURCES={active_sources}/{len(jobs)} "
        f"OPENSKY={opensky_now} (DELTA={opensky_delta}) LEAKS=0 ELAPSED={elapsed_sec}s"
    )
    print("  LAYERS:", dict(sorted(layer_counts.items())))
    print("  CONVERGENCE:", [(c["corridor"], f"{c['independentLayers']}L/{c['signalCount']}S") for c in convergence_list[:4]])
    if errors:
        print("  SOURCE_ERRORS:", [(e["source"], e["error"][:60]) for e in errors])
    if priv_report:
        print(f"  PRIVATE_ISOLATED ({private_dir}): Sayistay={priv_report['sayistay_count']} GitHub={priv_report['github_count']} Err={len(priv_report['errors'])}")

    if push:
        os.chdir(REPO_ROOT)
        stage_paths = [
            str(FEED_FILE.relative_to(REPO_ROOT)),
            str(NARKO_LIVE_FILE.relative_to(REPO_ROOT)),
        ]
        pub_idx = REPO_ROOT / "content" / "published-index.json"
        if pub_idx.is_file():
            stage_paths.append(str(pub_idx.relative_to(REPO_ROOT)))
        subprocess.run(["git", "add"] + stage_paths, check=True)
        diff = subprocess.run(["git", "diff", "--cached", "--quiet"])
        if diff.returncode != 0:
            msg = f"data(pipeline): automated OSINT fusion + narko-live + reader-index ({now_tsi.strftime('%Y-%m-%d %H:%M TSI')})"
            subprocess.run(["git", "commit", "-m", msg], check=True)
            subprocess.run(["git", "pull", "--rebase", "--autostash", "origin", "main"], check=True)
            subprocess.run(["git", "push", "origin", "main"], check=True)
            print("[OK] Pushed multilayer radar feed + narko-live + published-index to origin/main")
        else:
            print("[OK] No radar feed diff to push")


if __name__ == "__main__":
    do_push = "--push" in sys.argv
    do_private = "--with-private" in sys.argv
    run_fusion(push=do_push, with_private=do_private)
