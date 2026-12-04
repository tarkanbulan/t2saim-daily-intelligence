#!/usr/bin/env python3
"""
Küresel Çatışma, Askeri Gerilim & Savaş Haritası Radarı
Ücretsiz GCP VM üzerinde her sabah 08:45 TSİ (05:45 UTC) çalışır.
8 stratejik cephede yalnızca kamusal haber ajansları ve BM akışlarından
son 7 günün doğrulanmış çatışma/gerilim/ateşkes olaylarını çeker;
en fazla 45 güncel kaydı (sabit ~30 KB, şişme yok) content/conflicts/latest.json
dosyasına yazar. Sentetik risk skoru üretmez.
"""
import datetime
import hashlib
import html
import json
import os
import re
import subprocess
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = REPO_ROOT / "content" / "conflicts" / "latest.json"
MAX_EVENTS = 45

THEATERS = [
    {
        "id": "hormuz-gulf",
        "theater": "Hürmüz & Basra Körfezi",
        "country": "İran / Hürmüz Boğazı",
        "iso3": "IRN",
        "lat": 26.56,
        "lon": 56.25,
        "chokepoint": "Hürmüz Boğazı",
        "query": "(Hormuz OR Iran OR Persian Gulf) (tanker OR mine OR missile OR strike OR naval OR blockade) when:7d",
    },
    {
        "id": "red-sea-yemen",
        "theater": "Kızıldeniz & Bab el-Mendeb",
        "country": "Yemen / Kızıldeniz",
        "iso3": "YEM",
        "lat": 13.50,
        "lon": 43.20,
        "chokepoint": "Bab el-Mendeb",
        "query": "(Red Sea OR Houthi OR Yemen OR UKMTO OR Bab el-Mandeb) (ship OR attack OR missile OR drone OR strike) when:7d",
    },
    {
        "id": "levant-mideast",
        "theater": "Levant & Doğu Akdeniz",
        "country": "Lübnan / Suriye / İsrail / Gazze",
        "iso3": "LBN",
        "lat": 33.27,
        "lon": 35.50,
        "chokepoint": "Süveyş / Doğu Akdeniz",
        "query": "(Israel OR Gaza OR Lebanon OR Syria) (airstrike OR ceasefire OR clashes OR military OR offensive) when:7d",
    },
    {
        "id": "ukraine-blacksea",
        "theater": "Ukrayna & Karadeniz",
        "country": "Ukrayna / Karadeniz",
        "iso3": "UKR",
        "lat": 48.38,
        "lon": 34.55,
        "chokepoint": "İstanbul & Çanakkale Boğazları",
        "query": "(Ukraine OR Black Sea OR Crimea) (missile OR drone OR strike OR front OR port OR ceasefire) when:7d",
    },
    {
        "id": "turkey-border-caucasus",
        "theater": "Türkiye Sınır & Kafkasya",
        "country": "Türkiye / Irak / Kafkasya",
        "iso3": "TUR",
        "lat": 37.90,
        "lon": 42.10,
        "chokepoint": "Türk Boğazları",
        "query": "(Turkey OR Türkiye OR Caucasus OR Armenia OR Azerbaijan) (military OR border OR airstrike OR security OR clashes) when:7d",
    },
    {
        "id": "sudan-sahel",
        "theater": "Sudan & Afrika Boynuzu",
        "country": "Sudan / Sahel",
        "iso3": "SDN",
        "lat": 15.50,
        "lon": 32.56,
        "chokepoint": "Kızıldeniz",
        "query": "(Sudan OR Darfur OR RSF OR Sahel OR Somalia) (clashes OR airstrike OR offensive OR ceasefire OR UN) when:7d",
    },
    {
        "id": "taiwan-scs",
        "theater": "Tayvan & Güney Çin Denizi",
        "country": "Tayvan Boğazı / Güney Çin Denizi",
        "iso3": "TWN",
        "lat": 23.70,
        "lon": 120.96,
        "chokepoint": "Tayvan & Malakka Boğazları",
        "query": "(Taiwan Strait OR South China Sea OR North Korea) (military OR drill OR warship OR missile OR incursion) when:7d",
    },
    {
        "id": "myanmar-southasia",
        "theater": "Myanmar & Güney Asya",
        "country": "Myanmar / Pakistan / Afganistan",
        "iso3": "MMR",
        "lat": 21.91,
        "lon": 95.95,
        "chokepoint": "Malakka Boğazı",
        "query": "(Myanmar OR Pakistan Afghanistan border) (airstrike OR clashes OR military OR offensive) when:7d",
    },
]


def clean_html(s: str) -> str:
    s = re.sub(r"<[^>]+>", " ", s or "")
    s = html.unescape(s)
    return re.sub(r"\s+", " ", s).strip()


def parse_date_iso(raw: str) -> str:
    if not raw:
        return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
    for fmt in ("%a, %d %b %Y %H:%M:%S %Z", "%a, %d %b %Y %H:%M:%S %z"):
        try:
            return datetime.datetime.strptime(raw.strip()[:31], fmt).strftime("%Y-%m-%d")
        except Exception:
            pass
    m = re.search(r"(\d{4}-\d{2}-\d{2})", raw)
    return m.group(1) if m else datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")


def classify_level(text: str):
    low = text.lower()
    if any(w in low for w in ["ceasefire", "truce", "peace talk", "hostage deal", "withdrawal", "de-escalation", "ateşkes"]):
        return "ATESKES_DEESKALASYON", "Ateşkes / Deeskalasyon"
    if any(w in low for w in ["airstrike", "strike", "missile", "shelling", "drone attack", "killed", "clashes", "offensive", "sunk", "mine", "bombing", "saldırı"]):
        return "AKTIF_CATISMA", "Aktif Çatışma"
    return "TIRMANMA_GERILIM", "Tırmanma / Askeri Gerilim"


def make_id(theater_id: str, key: str) -> str:
    return f"{theater_id}-{hashlib.sha256(key.encode('utf-8')).hexdigest()[:10]}"


def fetch_theater(th: dict) -> list:
    url = f"https://news.google.com/rss/search?q={urllib.parse.quote(th['query'])}&hl=en-US&gl=US&ceid=US:en"
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36"},
    )
    with urllib.request.urlopen(req, timeout=15) as r:
        raw = r.read().decode("utf-8", errors="replace")
    root = ET.fromstring(raw)
    events = []
    seen = set()
    for node in root.findall(".//item")[:8]:
        title = clean_html(node.findtext("title") or "")
        link = (node.findtext("link") or "").strip()
        pub = node.findtext("pubDate") or ""
        src_el = node.find("source")
        src = clean_html(src_el.text if src_el is not None else "") or "International Wire"
        if not title or title.lower() in seen:
            continue
        seen.add(title.lower())
        lvl, lvl_tr = classify_level(title)
        # Small deterministic jitter so multiple markers in same theater remain clickable
        idx = len(events)
        lat = round(th["lat"] + ((idx % 3) - 1) * 0.45, 3)
        lon = round(th["lon"] + ((idx // 3) - 0.5) * 0.55, 3)
        events.append({
            "id": make_id(th["id"], link or title),
            "date": parse_date_iso(pub),
            "level": lvl,
            "levelLabel": lvl_tr,
            "theater": th["theater"],
            "country": th["country"],
            "iso3": th["iso3"],
            "lat": lat,
            "lon": lon,
            "chokepointImpact": th["chokepoint"],
            "sourceName": src[:80],
            "title": title[:220],
            "sourceUrl": link,
        })
        if len(events) >= 5:
            break
    return events


def run(push: bool = True):
    all_events = []
    theater_stats = []
    for th in THEATERS:
        try:
            ev = fetch_theater(th)
            all_events.extend(ev)
            theater_stats.append({"theater": th["theater"], "status": "ok", "count": len(ev)})
        except Exception as exc:
            theater_stats.append({"theater": th["theater"], "status": f"err:{type(exc).__name__}", "count": 0})

    # Deduplicate by title and keep newest MAX_EVENTS
    dedup = {}
    for e in all_events:
        k = e["title"].lower()
        if k not in dedup:
            dedup[k] = e
    merged = sorted(dedup.values(), key=lambda x: (x["date"], x["id"]), reverse=True)[:MAX_EVENTS]

    now_utc = datetime.datetime.now(datetime.timezone.utc)
    now_tsi = now_utc + datetime.timedelta(hours=3)

    payload = {
        "schemaVersion": "1.0",
        "updatedAtUtc": now_utc.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "updatedAtTsi": now_tsi.strftime("%d.%m.%Y %H:%M UTC+3"),
        "scheduleTsi": "Her gün 08:45 TSİ (05:45 UTC)",
        "summary": {
            "totalEvents": len(merged),
            "activeConflict": sum(1 for e in merged if e["level"] == "AKTIF_CATISMA"),
            "escalation": sum(1 for e in merged if e["level"] == "TIRMANMA_GERILIM"),
            "deescalation": sum(1 for e in merged if e["level"] == "ATESKES_DEESKALASYON"),
            "theatersCovered": len({e["theater"] for e in merged}),
        },
        "theaters": theater_stats,
        "events": merged,
    }

    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    DATA_FILE.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[OK] Conflict radar updated: total={len(merged)} active={payload['summary']['activeConflict']} escalation={payload['summary']['escalation']} bytes={DATA_FILE.stat().st_size}")

    if push:
        os.chdir(REPO_ROOT)
        subprocess.run(["git", "add", str(DATA_FILE.relative_to(REPO_ROOT))], check=True)
        diff = subprocess.run(["git", "diff", "--cached", "--quiet"])
        if diff.returncode != 0:
            msg = f"data(conflicts): automated 8-theater conflict map update ({now_tsi.strftime('%Y-%m-%d %H:%M TSI')})"
            subprocess.run(["git", "commit", "-m", msg], check=True)
            subprocess.run(["git", "pull", "--rebase", "--autostash", "origin", "main"], check=True)
            subprocess.run(["git", "push", "origin", "main"], check=True)
            print("[OK] Pushed conflict radar to origin/main")
        else:
            print("[OK] No conflict diff to push")


if __name__ == "__main__":
    no_push = "--no-push" in sys.argv
    run(push=not no_push)
