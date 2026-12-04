#!/usr/bin/env python3
"""
23 Ülke 1 Yıllık Ekonomik & Finansal Kriz Takvimi — GCP Günlük OSINT Radarı
Ücretsiz GCP VM üzerinde her sabah 08:30 TSİ (05:30 UTC) çalışır.
Sitede yayınlanan 23 ülke takvimini okur, her ülke için son 7 günün
ekonomik/finansal/merkez bankası/borç/kur OSINT haber akışını çeker ve
ülke başına en fazla 5 güncel kaydı content/ews/osint_live.json dosyasına yazar
(sabit ~75 KB, asla şişmez).
"""
import csv
import datetime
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
EWS_DIR = REPO_ROOT / "content" / "ews"
FORECAST_CSV = EWS_DIR / "07_KANONIK_23_ULKE_1Y_EWS_ACH_LAMP_1M_AMMCMC_FORECAST_V280.csv"
OUT_FILE = EWS_DIR / "osint_live.json"
MAX_PER_COUNTRY = 5

ISO3_TO_QUERY_EN = {
    "TUR": ("Turkey", "central bank OR inflation OR lira OR BIST OR treasury OR Halkbank OR IMF"),
    "USA": ("United States", "Federal Reserve OR treasury yields OR debt OR inflation OR banking"),
    "DEU": ("Germany", "Bundesbank OR recession OR industrial OR DAX OR ECB OR debt"),
    "GBR": ("United Kingdom", "Bank of England OR gilt yields OR pound OR inflation OR fiscal"),
    "FRA": ("France", "French debt OR budget deficit OR OAT yields OR ECB OR strikes"),
    "ITA": ("Italy", "Italian bonds OR BTP OR ECB OR banking OR fiscal deficit"),
    "ESP": ("Spain", "Spain economy OR inflation OR banking OR ECB OR fiscal"),
    "PRT": ("Portugal", "Portugal economy OR fiscal OR banking OR ECB"),
    "JPN": ("Japan", "Bank of Japan OR yen OR JGB yields OR inflation"),
    "KOR": ("South Korea", "Bank of Korea OR won OR exports OR household debt"),
    "IND": ("India", "Reserve Bank of India OR rupee OR inflation OR fiscal"),
    "BRA": ("Brazil", "Brazil central bank OR real OR fiscal deficit OR Selic"),
    "MEX": ("Mexico", "Banxico OR peso OR tariffs OR fiscal OR inflation"),
    "ARG": ("Argentina", "Argentina IMF OR peso OR central bank OR inflation OR reserves"),
    "ZAF": ("South Africa", "South Africa rand OR SARB OR Eskom OR debt"),
    "EGY": ("Egypt", "Egypt IMF OR pound OR Suez OR central bank OR debt"),
    "PAK": ("Pakistan", "Pakistan IMF OR rupee OR debt OR central bank OR inflation"),
    "NGA": ("Nigeria", "Nigeria naira OR central bank OR oil OR inflation"),
    "IDN": ("Indonesia", "Bank Indonesia OR rupiah OR fiscal OR commodity"),
    "POL": ("Poland", "Poland zloty OR NBP OR inflation OR EU funds"),
    "SAU": ("Saudi Arabia", "Saudi Arabia oil OR fiscal deficit OR Aramco OR Vision 2030"),
    "ARE": ("UAE", "UAE central bank OR Dubai OR sanctions OR oil OR banking"),
    "RUS": ("Russia", "Russia ruble OR central bank OR sanctions OR oil OR inflation"),
    "CAN": ("Canada", "Bank of Canada OR housing OR tariffs OR inflation"),
    "AUS": ("Australia", "RBA OR Australian dollar OR iron ore OR inflation"),
    "CHE": ("Switzerland", "Swiss National Bank OR franc OR banking"),
    "NLD": ("Netherlands", "Netherlands economy OR ECB OR trade OR fiscal"),
    "GRC": ("Greece", "Greece economy OR bonds OR banking OR ECB"),
}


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


def fetch_country_osint(iso3: str, country_tr: str) -> list:
    if iso3 == "TUR":
        q = "(TCMB OR enflasyon OR dolar OR Hazine OR tahkim OR Halkbank OR fon OR borsa) Türkiye when:7d"
        url = f"https://news.google.com/rss/search?q={urllib.parse.quote(q)}&hl=tr&gl=TR&ceid=TR:tr"
    else:
        en_name, kws = ISO3_TO_QUERY_EN.get(
            iso3, (country_tr, "central bank OR inflation OR debt OR currency OR crisis")
        )
        q = f'"{en_name}" ({kws}) when:7d'
        url = f"https://news.google.com/rss/search?q={urllib.parse.quote(q)}&hl=en-US&gl=US&ceid=US:en"

    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36"},
    )
    with urllib.request.urlopen(req, timeout=15) as r:
        raw = r.read().decode("utf-8", errors="replace")

    root = ET.fromstring(raw)
    items = []
    seen = set()
    for node in root.findall(".//item")[:10]:
        title = clean_html(node.findtext("title") or "")
        link = (node.findtext("link") or "").strip()
        pub = node.findtext("pubDate") or ""
        source_el = node.find("source")
        source = clean_html(source_el.text if source_el is not None else "") or "Google News RSS"
        if not title or title.lower() in seen:
            continue
        seen.add(title.lower())
        items.append({
            "date": parse_date_iso(pub),
            "title": title[:210],
            "source": source[:80],
            "url": link,
        })
        if len(items) >= MAX_PER_COUNTRY:
            break
    return items


def run(push: bool = True):
    if not FORECAST_CSV.exists():
        print("ERROR: Forecast CSV not found:", FORECAST_CSV)
        sys.exit(1)

    countries = []
    with FORECAST_CSV.open("r", encoding="utf-8") as f:
        reader = csv.reader(f)
        header = next(reader, None)
        for row in reader:
            if len(row) < 9:
                continue
            countries.append((row[2].strip(), row[3].strip(), row[8].strip()))

    by_country = {}
    ok_countries = 0
    total_items = 0
    for iso3, name_tr, crisis_label in countries:
        try:
            items = fetch_country_osint(iso3, name_tr)
            by_country[iso3] = items
            if items:
                ok_countries += 1
                total_items += len(items)
        except Exception as exc:
            by_country[iso3] = []
            print(f"  [WARN] {iso3} ({name_tr}): {type(exc).__name__}")

    now_utc = datetime.datetime.now(datetime.timezone.utc)
    now_tsi = now_utc + datetime.timedelta(hours=3)
    payload = {
        "schemaVersion": "1.0",
        "updatedAtUtc": now_utc.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "updatedAtTsi": now_tsi.strftime("%d.%m.%Y %H:%M UTC+3"),
        "scheduleTsi": "Her gün 08:30 TSİ (05:30 UTC)",
        "countriesTracked": len(countries),
        "countriesWithSignals": ok_countries,
        "totalSignals": total_items,
        "byCountry": by_country,
    }

    OUT_FILE.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[OK] EWS 23-Country OSINT updated: countries={ok_countries}/{len(countries)} signals={total_items} bytes={OUT_FILE.stat().st_size}")

    if push:
        os.chdir(REPO_ROOT)
        subprocess.run(["git", "add", str(OUT_FILE.relative_to(REPO_ROOT))], check=True)
        diff = subprocess.run(["git", "diff", "--cached", "--quiet"])
        if diff.returncode != 0:
            msg = f"data(ews-osint): 23-country calendar daily OSINT ({now_tsi.strftime('%Y-%m-%d %H:%M TSI')}, {total_items} signals)"
            subprocess.run(["git", "commit", "-m", msg], check=True)
            subprocess.run(["git", "pull", "--rebase", "--autostash", "origin", "main"], check=True)
            subprocess.run(["git", "push", "origin", "main"], check=True)
            print("[OK] Pushed EWS OSINT to origin/main")
        else:
            print("[OK] No EWS OSINT diff to push")


if __name__ == "__main__":
    no_push = "--no-push" in sys.argv
    run(push=not no_push)
