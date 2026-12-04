#!/usr/bin/env python3
"""
Küresel Yaptırım, Sızıntı & Zincir İçi Müdahale Radarı (Vektör A / B / C)
Ücretsiz GCP VM üzerinde günlük cron (05:00 UTC / 08:00 TSİ) ile çalışır.
Yalnızca birincil kamusal RSS/web kaynaklarından gerçek olayları çeker;
yapay/sentetik skor üretmez.
"""
import datetime
import hashlib
import html
import json
import os
import re
import subprocess
import sys
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = REPO_ROOT / "content" / "interdiction" / "latest.json"
MAX_ALERTS = 60

COUNTRY_GEO = [
    (["turkey", "turkish", "istanbul", "ankara", "türkiye"], "Türkiye", "TUR", 41.0082, 28.9784),
    (["iran", "iranian", "tehran", "irgc"], "İran", "IRN", 35.6892, 51.3890),
    (["russia", "russian", "moscow", "kremlin", "rosstat", "garantex"], "Rusya", "RUS", 55.7558, 37.6173),
    (["uae", "dubai", "abu dhabi", "emirates"], "Birleşik Arap Emirlikleri", "ARE", 25.2048, 55.2708),
    (["china", "chinese", "hong kong", "beijing", "shanghai"], "Çin / Hong Kong", "CHN", 22.3193, 114.1694),
    (["north korea", "dprk", "pyongyang", "lazarus"], "Kuzey Kore", "PRK", 39.0392, 125.7625),
    (["venezuela", "caracas", "maduro"], "Venezuela", "VEN", 10.4806, -66.9036),
    (["mexico", "mexican", "sinaloa", "cjng", "cartel"], "Meksika", "MEX", 19.4326, -99.1332),
    (["guatemala", "lorenzana", "huistas"], "Guatemala", "GTM", 14.6349, -90.5069),
    (["colombia", "bogota"], "Kolombiya", "COL", 4.7110, -74.0721),
    (["lebanon", "beirut", "hizballah", "hezbollah"], "Lübnan", "LBN", 33.8938, 35.5018),
    (["syria", "damascus"], "Suriye", "SYR", 33.5138, 36.2765),
    (["libya", "tripoli"], "Libya", "LBY", 32.8872, 13.1913),
    (["spain", "spanish", "madrid"], "İspanya", "ESP", 40.4168, -3.7038),
    (["portugal", "lisbon"], "Portekiz", "PRT", 38.7223, -9.1393),
    (["united kingdom", "london", "uk ", "britain"], "Birleşik Krallık", "GBR", 51.5074, -0.1278),
    (["germany", "berlin", "german"], "Almanya", "DEU", 52.5200, 13.4050),
    (["malta", "curacao", "curaçao"], "Malta / Curaçao", "MLT", 35.8989, 14.5146),
    (["cayman", "panama", "seychelles", "samoa", "offshore"], "Offshore Merkez", "CYM", 19.3133, -81.2546),
    (["canada", "canadian", "toronto"], "Kanada", "CAN", 43.6532, -79.3832),
    (["cambodia", "myanmar", "laos"], "Güneydoğu Asya", "KHM", 11.5564, 104.9282),
    (["cuba", "havana"], "Küba", "CUB", 23.1136, -82.3666),
    (["belarus", "minsk"], "Belarus", "BLR", 53.9006, 27.5590),
    (["sudan", "yemen", "houthi"], "Kızıldeniz / Yemen", "YEM", 15.3694, 44.1910),
]

FEEDS = [
    {
        "id": "ofac-treasury",
        "name": "US Treasury / OFAC Recent Actions",
        "vector": "A",
        "vectorLabel": "Resmi Yaptırım & Statü",
        "agency": "US OFAC / Treasury",
        "url": "https://ofac.treasury.gov/recent-actions",
        "kind": "ofac_html",
    },
    {
        "id": "fincen-press",
        "name": "FinCEN Press Releases & Section 311/9714",
        "vector": "A",
        "vectorLabel": "Resmi Yaptırım & Statü",
        "agency": "US FinCEN",
        "url": "https://www.fincen.gov/news-room/news-releases",
        "kind": "fincen_html",
    },
    {
        "id": "unsc-sanctions",
        "name": "BM Güvenlik Konseyi Yaptırım Akışı",
        "vector": "A",
        "vectorLabel": "Resmi Yaptırım & Statü",
        "agency": "BM Güvenlik Konseyi",
        "url": "https://news.un.org/feed/subscribe/en/news/topic/peace-and-security/feed/rss.xml",
        "kind": "rss_sanctions",
    },
    {
        "id": "icij-feed",
        "name": "ICIJ Investigative Feed",
        "vector": "B",
        "vectorLabel": "Büyük Veri Sızıntısı & Araştırma",
        "agency": "ICIJ",
        "url": "https://www.icij.org/feed/",
        "kind": "rss",
    },
    {
        "id": "occrp-feed",
        "name": "OCCRP Investigative Feed",
        "vector": "B",
        "vectorLabel": "Büyük Veri Sızıntısı & Araştırma",
        "agency": "OCCRP",
        "url": "https://www.occrp.org/en/rss.xml",
        "kind": "rss",
    },
    {
        "id": "ddosecrets",
        "name": "Distributed Denial of Secrets (DDoSecrets)",
        "vector": "B",
        "vectorLabel": "Büyük Veri Sızıntısı",
        "agency": "DDoSecrets",
        "url": "https://ddosecrets.com/feed.xml",
        "kind": "rss",
    },
    {
        "id": "onchain-interdiction",
        "name": "Kamusal TRC-20 / USDT Kara Liste Takibi",
        "vector": "C",
        "vectorLabel": "Zincir İçi / TRC-20 Kara Liste",
        "agency": "On-Chain Public Monitor",
        "url": "https://usdtbanlist.com/latest-tron-blacklist-events",
        "kind": "usdt_html",
    },
    {
        "id": "tr-legal-en",
        "name": "Türkiye Uluslararası Mahkeme & Tahkim (Halkbank / ICSID / DOJ / ECHR)",
        "vector": "A",
        "vectorLabel": "Türkiye Hukuk, Tahkim & Soruşturma",
        "agency": "Uluslararası Hukuk & Tahkim Radarı",
        "url": "https://news.google.com/rss/search?q=(Halkbank+OR+ICSID+OR+arbitration+OR+OFAC+OR+ECHR+OR+DOJ)+(Turkey+OR+Turkiye)+when:14d&hl=en-US&gl=US&ceid=US:en",
        "kind": "rss_tr_legal",
    },
    {
        "id": "tr-legal-tr",
        "name": "Türkiye Mahkeme, Tahkim, MASAK & Soruşturma (TR)",
        "vector": "A",
        "vectorLabel": "Türkiye Hukuk, Tahkim & Soruşturma",
        "agency": "Türkiye Hukuk & Soruşturma Radarı",
        "url": "https://news.google.com/rss/search?q=(Halkbank+OR+tahkim+OR+ICSID+OR+A%C4%B0HM+OR+MASAK+OR+soru%C5%9Fturma+OR+OFAC)+T%C3%BCrkiye+when:14d&hl=tr&gl=TR&ceid=TR:tr",
        "kind": "rss_tr_legal",
    },
]


def fetch_text(url: str, timeout: int = 20) -> str:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36",
            "Accept": "application/rss+xml, application/xml, text/xml, text/html;q=0.9, */*;q=0.8",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="replace")


def clean_html(text: str) -> str:
    s = re.sub(r"<[^>]+>", " ", text or "")
    s = html.unescape(s)
    return re.sub(r"\s+", " ", s).strip()


def infer_geo(text: str):
    low = text.lower()
    for keys, name, iso3, lat, lon in COUNTRY_GEO:
        if any(k in low for k in keys):
            return name, iso3, lat, lon
    return "Küresel / Çoklu Bölge", "USA", 38.9072, -77.0369


def parse_date_iso(raw: str) -> str:
    if not raw:
        return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
    m = re.search(r"(\d{4})-(\d{2})-(\d{2})", raw)
    if m:
        return m.group(0)
    for fmt in ("%a, %d %b %Y %H:%M:%S %z", "%a, %d %b %Y %H:%M:%S %Z", "%B %d, %Y", "%b %d, %Y"):
        try:
            dt = datetime.datetime.strptime(raw.strip()[:31], fmt)
            return dt.strftime("%Y-%m-%d")
        except Exception:
            pass
    return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")


def make_id(prefix: str, key: str) -> str:
    h = hashlib.sha256(key.encode("utf-8")).hexdigest()[:10]
    return f"{prefix}-{h}"


def parse_rss(raw_xml: str, feed: dict, filter_sanctions: bool = False) -> list:
    items = []
    root = ET.fromstring(raw_xml)
    nodes = root.findall(".//item") or root.findall(".//{http://www.w3.org/2005/Atom}entry")
    for node in nodes[:8]:
        title = clean_html(
            (node.findtext("title") or node.findtext("{http://www.w3.org/2005/Atom}title") or "")
        )
        link = (node.findtext("link") or "").strip()
        if not link:
            link_el = node.find("{http://www.w3.org/2005/Atom}link")
            if link_el is not None:
                link = link_el.attrib.get("href", "").strip()
        desc = clean_html(
            node.findtext("description")
            or node.findtext("{http://www.w3.org/2005/Atom}summary")
            or ""
        )
        pub = (
            node.findtext("pubDate")
            or node.findtext("{http://www.w3.org/2005/Atom}updated")
            or ""
        )
        if not title:
            continue
        if filter_sanctions:
            blob = (title + " " + desc).lower()
            if not any(w in blob for w in ["sanction", "embargo", "security council", "illicit", "arms", "launder", "freeze", "blacklis"]):
                continue
        country, iso3, lat, lon = infer_geo(title + " " + desc)
        items.append({
            "id": make_id(feed["id"], link or title),
            "date": parse_date_iso(pub),
            "vector": feed["vector"],
            "vectorLabel": feed["vectorLabel"],
            "severity": "critical" if any(w in title.lower() for w in ["sanction", "leak", "fincen", "section 311", "terror", "cartel", "cutoff"]) else "high",
            "agency": feed["agency"],
            "title": title[:220],
            "summary": (desc[:420] + ("..." if len(desc) > 420 else "")) if desc else title,
            "country": country,
            "iso3": iso3,
            "lat": lat,
            "lon": lon,
            "entities": [feed["agency"], country],
            "sourceName": feed["name"],
            "sourceUrl": link or feed["url"],
        })
    return items[:5]


def parse_ofac_html(raw_html: str, feed: dict) -> list:
    items = []
    # Match links to /recent-actions/YYYYMMDD...
    for m in re.finditer(r'href="(/recent-actions/\d{8}[^"]*)"[^>]*>([^<]{10,200})</a>', raw_html, re.I):
        href, title = m.group(1), clean_html(m.group(2))
        url = "https://ofac.treasury.gov" + href
        dm = re.search(r"/recent-actions/(\d{4})(\d{2})(\d{2})", href)
        date_str = f"{dm.group(1)}-{dm.group(2)}-{dm.group(3)}" if dm else parse_date_iso("")
        country, iso3, lat, lon = infer_geo(title)
        items.append({
            "id": make_id("ofac", url),
            "date": date_str,
            "vector": "A",
            "vectorLabel": feed["vectorLabel"],
            "severity": "critical" if any(w in title.lower() for w in ["designation", "counter terrorism", "iran", "russia", "narcotics"]) else "high",
            "agency": "US OFAC",
            "title": title[:220],
            "summary": f"US OFAC Resmi Güncelleme ({date_str}): {title}",
            "country": country,
            "iso3": iso3,
            "lat": lat,
            "lon": lon,
            "entities": ["US OFAC", country],
            "sourceName": "US OFAC Recent Actions",
            "sourceUrl": url,
        })
        if len(items) >= 6:
            break
    return items


def parse_fincen_html(raw_html: str, feed: dict) -> list:
    items = []
    for m in re.finditer(r'href="(/news/news-releases/[^"]+)"[^>]*>([^<]{12,220})</a>', raw_html, re.I):
        href, title = m.group(1), clean_html(m.group(2))
        url = "https://www.fincen.gov" + href
        country, iso3, lat, lon = infer_geo(title)
        items.append({
            "id": make_id("fincen", url),
            "date": parse_date_iso(""),
            "vector": "A",
            "vectorLabel": feed["vectorLabel"],
            "severity": "critical" if any(w in title.lower() for w in ["section 311", "9714", "cutoff", "sever", "money laundering", "sanction"]) else "high",
            "agency": "US FinCEN",
            "title": title[:220],
            "summary": f"FinCEN Resmi Duyurusu: {title}",
            "country": country,
            "iso3": iso3,
            "lat": lat,
            "lon": lon,
            "entities": ["US FinCEN", country],
            "sourceName": "FinCEN Press Releases",
            "sourceUrl": url,
        })
        if len(items) >= 5:
            break
    return items


def parse_usdt_html(raw_html: str, feed: dict) -> list:
    # Extract Tron addresses (T...) from public blacklist page if present
    addrs = list(dict.fromkeys(re.findall(r"\bT[A-Za-z0-9]{33}\b", raw_html)))
    if not addrs:
        return []
    today = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
    sample = addrs[:4]
    return [{
        "id": make_id("usdt-trc20", today + "-" + sample[0]),
        "date": today,
        "vector": "C",
        "vectorLabel": feed["vectorLabel"],
        "severity": "high",
        "agency": "Tron / Tether Public Blacklist",
        "title": f"Kamusal TRC-20 USDT Kara Liste Güncellemesi ({len(addrs)} adres görüntülendi)",
        "summary": f"usdtbanlist.com kamusal akışında {len(addrs)} Tron TRC-20 kara liste adresi tespit edildi. Örnek düğümler: {', '.join(sample)}.",
        "country": "Küresel / Zincir İçi",
        "iso3": "USA",
        "lat": 22.3193,
        "lon": 114.1694,
        "entities": sample,
        "sourceName": "usdtbanlist.com",
        "sourceUrl": feed["url"],
    }]


def run(push: bool = True):
    existing = {}
    if DATA_FILE.exists():
        existing = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    alerts_by_id = {a["id"]: a for a in existing.get("alerts", [])}
    seen_titles = {a["title"].strip().lower() for a in alerts_by_id.values()}

    feed_statuses = []
    new_count = 0

    for feed in FEEDS:
        status = "ok"
        fetched = []
        try:
            raw = fetch_text(feed["url"])
            kind = feed["kind"]
            if kind == "ofac_html":
                fetched = parse_ofac_html(raw, feed)
            elif kind == "fincen_html":
                fetched = parse_fincen_html(raw, feed)
            elif kind == "rss_sanctions":
                fetched = parse_rss(raw, feed, filter_sanctions=True)
            elif kind == "rss":
                fetched = parse_rss(raw, feed, filter_sanctions=False)
            elif kind == "rss_tr_legal":
                fetched = parse_rss(raw, feed, filter_sanctions=False)
                for it in fetched:
                    it["country"] = "Türkiye"
                    it["iso3"] = "TUR"
                    it["lat"] = 39.9334
                    it["lon"] = 32.8597
                    if "Türkiye Hukuk & Tahkim" not in it["entities"]:
                        it["entities"].append("Türkiye Hukuk & Tahkim")
            elif kind == "usdt_html":
                fetched = parse_usdt_html(raw, feed)
            if not fetched:
                status = "empty"
        except Exception as exc:
            status = f"err:{type(exc).__name__}"

        for item in fetched:
            t_key = item["title"].strip().lower()
            if item["id"] not in alerts_by_id and t_key not in seen_titles:
                alerts_by_id[item["id"]] = item
                seen_titles.add(t_key)
                new_count += 1

        feed_statuses.append({
            "id": feed["id"],
            "name": feed["name"],
            "vector": feed["vector"],
            "url": feed["url"],
            "status": status,
            "itemsFetched": len(fetched),
        })

    merged = sorted(
        alerts_by_id.values(),
        key=lambda x: (x.get("date", ""), x.get("id", "")),
        reverse=True,
    )[:MAX_ALERTS]

    now_utc = datetime.datetime.now(datetime.timezone.utc)
    now_tsi = now_utc + datetime.timedelta(hours=3)

    payload = {
        "schemaVersion": "1.0",
        "updatedAtUtc": now_utc.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "updatedAtTsi": now_tsi.strftime("%d.%m.%Y %H:%M UTC+3"),
        "generator": "gcp-free-tier-interdiction-radar",
        "scheduleTsi": "Her gün 08:00 TSİ (05:00 UTC)",
        "summary": {
            "totalAlerts": len(merged),
            "vectorA": sum(1 for a in merged if a["vector"] == "A"),
            "vectorB": sum(1 for a in merged if a["vector"] == "B"),
            "vectorC": sum(1 for a in merged if a["vector"] == "C"),
            "countriesCovered": len({a["country"] for a in merged}),
        },
        "feeds": feed_statuses,
        "alerts": merged,
    }

    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    DATA_FILE.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[OK] Interdiction radar updated: total={len(merged)} new={new_count}")
    for fs in feed_statuses:
        print(f"  - {fs['id']}: {fs['status']} ({fs['itemsFetched']})")

    if push:
        os.chdir(REPO_ROOT)
        subprocess.run(["git", "add", str(DATA_FILE.relative_to(REPO_ROOT))], check=True)
        diff = subprocess.run(["git", "diff", "--cached", "--quiet"])
        if diff.returncode != 0:
            msg = f"data(interdiction): automated Vector A/B/C update ({now_tsi.strftime('%Y-%m-%d %H:%M TSI')}, +{new_count})"
            subprocess.run(["git", "commit", "-m", msg], check=True)
            subprocess.run(["git", "pull", "--rebase", "--autostash", "origin", "main"], check=True)
            subprocess.run(["git", "push", "origin", "main"], check=True)
            print("[OK] Pushed to origin/main")
        else:
            print("[OK] No diff to push")


if __name__ == "__main__":
    no_push = "--no-push" in sys.argv
    run(push=not no_push)
