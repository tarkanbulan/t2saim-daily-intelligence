#!/usr/bin/env python3
"""
BM Global Platform / IMF PortWatch — Küresel Deniz Darboğazları & Kriz Radarı
Ücretsiz GCP VM üzerinde günlük cron (05:15 UTC / 08:15 TSİ) ile çalışır.
Yalnızca IMF PortWatch (UN Global Platform AIS) kamusal REST API'sinden gerçek
günlük geçiş sayılarını çeker; 7 günlük ortalama ile 90 günlük baz ortalamayı
karşılaştırarak nesnel anomali yüzdesi hesaplar.
"""
import datetime
import json
import os
import subprocess
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = REPO_ROOT / "content" / "chokepoints" / "latest.json"

PORTWATCH_URL = (
    "https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services/"
    "Daily_Chokepoints_Data/FeatureServer/0/query"
)

# Koordinat ve stratejik kargo kataloğu (PortWatch portname eşleşmesi)
CHOKEPOINT_META = {
    "Strait of Hormuz": {"tr": "Hürmüz Boğazı", "lat": 26.56, "lon": 56.25, "cargo": "Ham Petrol (~%20 Küresel Arz) & Katar LNG"},
    "Bab el-Mandeb Strait": {"tr": "Bab el-Mendeb (Kızıldeniz)", "lat": 12.58, "lon": 43.34, "cargo": "Avrupa–Asya Konteyner & Enerji Hattı"},
    "Suez Canal": {"tr": "Süveyş Kanalı", "lat": 30.42, "lon": 32.35, "cargo": "Asya–Avrupa Doğrudan Deniz Koridoru"},
    "Bosporus Strait": {"tr": "İstanbul Boğazı", "lat": 41.12, "lon": 29.08, "cargo": "Karadeniz Tahılı, Hazar/Rus Petrolü & Gübre"},
    "Dardanelles Strait": {"tr": "Çanakkale Boğazı", "lat": 40.20, "lon": 26.40, "cargo": "Karadeniz–Akdeniz Enerji & Dökme Yük"},
    "Malacca Strait": {"tr": "Malakka Boğazı", "lat": 2.50, "lon": 101.50, "cargo": "Asya Enerji, LNG & Küresel Konteyner"},
    "Panama Canal": {"tr": "Panama Kanalı", "lat": 9.08, "lon": -79.68, "cargo": "ABD–Asya Tahıl, Konteyner & LNG"},
    "Cape of Good Hope": {"tr": "Ümit Burnu", "lat": -34.35, "lon": 18.47, "cargo": "Kızıldeniz Alternatif Kaçış Rotası"},
    "Gibraltar Strait": {"tr": "Cebelitarık Boğazı", "lat": 35.97, "lon": -5.45, "cargo": "Akdeniz–Atlantik Ana Giriş Kapısı"},
    "Taiwan Strait": {"tr": "Tayvan Boğazı", "lat": 24.00, "lon": 119.50, "cargo": "Yarı İletken, Elektronik & Asya Ticareti"},
    "Lombok Strait": {"tr": "Lombok Boğazı", "lat": -8.50, "lon": 115.70, "cargo": "Derin Su Tanker & Capesize Dökme Yük"},
    "Sunda Strait": {"tr": "Sunda Boğazı", "lat": -6.00, "lon": 105.70, "cargo": "Güneydoğu Asya Bölgesel Deniz Hattı"},
    "Danish Straits": {"tr": "Danimarka Boğazları", "lat": 55.50, "lon": 11.50, "cargo": "Baltık Petrolü, Tahıl & Kuzey Denizi"},
    "Dover Strait": {"tr": "Dover Boğazı", "lat": 51.05, "lon": 1.45, "cargo": "Kuzey Avrupa–Atlantik Yoğun Konteyner"},
    "Korean Strait": {"tr": "Kore Boğazı", "lat": 34.50, "lon": 129.50, "cargo": "Doğu Asya Sanayi & Otomotiv Lojistiği"},
    "Luzon Strait": {"tr": "Luzon Boğazı", "lat": 20.50, "lon": 121.00, "cargo": "Pasifik–Güney Çin Denizi Koridoru"},
    "Makassar Strait": {"tr": "Makassar Boğazı", "lat": -1.00, "lon": 118.50, "cargo": "Endonezya Kömür & Nikel Koridoru"},
    "Ombai Strait": {"tr": "Ombai Boğazı", "lat": -8.50, "lon": 125.00, "cargo": "Avustralya–Asya LNG & Cevher Hattı"},
    "Torres Strait": {"tr": "Torres Boğazı", "lat": -10.50, "lon": 142.20, "cargo": "Avustralya–Pasifik Deniz Geçidi"},
    "Yucatan Channel": {"tr": "Yucatán Kanalı", "lat": 21.50, "lon": -85.80, "cargo": "Meksika Körfezi Enerji & Konteyner"},
    "Kerch Strait": {"tr": "Kerç Boğazı", "lat": 45.30, "lon": 36.60, "cargo": "Azak Denizi Tahıl & Bölgesel Enerji"},
    "Bering Strait": {"tr": "Bering Boğazı", "lat": 65.70, "lon": -168.90, "cargo": "Arktik Deniz Rotası"},
    "Magellan Strait": {"tr": "Macellan Boğazı", "lat": -53.50, "lon": -70.80, "cargo": "Güney Amerika Atlantik–Pasifik Geçidi"},
    "Tsugaru Strait": {"tr": "Tsugaru Boğazı", "lat": 41.50, "lon": 140.60, "cargo": "Japonya Kuzey Deniz Koridoru"},
}


def fetch_portwatch_rows(days_back: int = 100) -> list:
    cutoff = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=days_back)).strftime("%Y-%m-%d")
    all_rows = []
    offset = 0
    page_size = 2000
    while True:
        params = urllib.parse.urlencode({
            "where": f"date >= '{cutoff}'",
            "outFields": "portname,date,n_total,n_tanker,n_container,capacity",
            "orderByFields": "date ASC",
            "resultOffset": offset,
            "resultRecordCount": page_size,
            "f": "json",
        })
        url = f"{PORTWATCH_URL}?{params}"
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=25) as r:
            d = json.loads(r.read().decode("utf-8"))
        feats = d.get("features", [])
        if not feats:
            break
        for f in feats:
            all_rows.append(f.get("attributes", {}))
        if len(feats) < page_size:
            break
        offset += page_size
    return all_rows


def classify_status(pct_change: float):
    if pct_change <= -30.0:
        return "CRITICAL_STRESS", "KRİTİK DARBOĞAZ STRESİ"
    if pct_change <= -15.0:
        return "ELEVATED_STRESS", "DÜŞÜŞ / STRES UYARISI"
    if pct_change >= 20.0:
        return "REROUTING_SPIKE", "ROTA KAYMASI / YIĞILMA"
    return "NORMAL", "NORMAL SEYİR"


def fetch_energy_fx_band() -> dict:
    band = {
        "tcmbDate": None,
        "usdTry": None,
        "eurTry": None,
        "quotes": [],
    }
    try:
        req = urllib.request.Request(
            "https://www.tcmb.gov.tr/kurlar/today.xml",
            headers={"User-Agent": "Mozilla/5.0"},
        )
        with urllib.request.urlopen(req, timeout=15) as r:
            root = ET.fromstring(r.read())
            band["tcmbDate"] = root.attrib.get("Tarih")
            for cur in root.findall("Currency"):
                code = cur.attrib.get("CurrencyCode")
                val = cur.findtext("ForexSelling")
                if code == "USD" and val:
                    band["usdTry"] = round(float(val), 4)
                elif code == "EUR" and val:
                    band["eurTry"] = round(float(val), 4)
    except Exception:
        pass

    for sym, label, unit in [
        ("BZ=F", "Brent Petrol", "$/varil"),
        ("GC=F", "Ons Altın", "$/oz"),
        ("^TNX", "ABD 10Y Tahvil", "%"),
        ("DX-Y.NYB", "Dolar Endeksi (DXY)", "puan"),
    ]:
        try:
            u = f"https://query1.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(sym)}?range=5d&interval=1d"
            req = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=12) as r:
                d = json.loads(r.read().decode("utf-8"))
                meta = d["chart"]["result"][0]["meta"]
                price = meta.get("regularMarketPrice")
                prev = meta.get("chartPreviousClose")
                if price is not None:
                    pct = ((price - prev) / prev * 100.0) if prev else None
                    band["quotes"].append({
                        "symbol": sym,
                        "label": label,
                        "unit": unit,
                        "price": round(float(price), 2),
                        "pctChange": round(float(pct), 2) if pct is not None else None,
                    })
        except Exception:
            pass
    return band


def run(push: bool = True):
    rows = fetch_portwatch_rows(days_back=100)
    by_port = defaultdict(list)
    for r in rows:
        name = r.get("portname")
        dt = r.get("date")
        if name and dt:
            by_port[name].append({
                "date": str(dt)[:10],
                "total": int(r.get("n_total") or 0),
                "tanker": int(r.get("n_tanker") or 0),
                "container": int(r.get("n_container") or 0),
                "capacity": int(r.get("capacity") or 0),
            })

    chokepoints = []
    latest_data_date = ""
    for name, series in by_port.items():
        series.sort(key=lambda x: x["date"])
        if len(series) < 10:
            continue
        last_date = series[-1]["date"]
        if last_date > latest_data_date:
            latest_data_date = last_date

        recent_7 = series[-7:]
        baseline = series[:-7] if len(series) > 14 else series
        avg7_total = sum(x["total"] for x in recent_7) / len(recent_7)
        avg90_total = sum(x["total"] for x in baseline) / len(baseline)
        avg7_tanker = sum(x["tanker"] for x in recent_7) / len(recent_7)
        avg90_tanker = sum(x["tanker"] for x in baseline) / len(baseline)

        pct_total = ((avg7_total - avg90_total) / avg90_total * 100.0) if avg90_total > 0 else 0.0
        pct_tanker = ((avg7_tanker - avg90_tanker) / avg90_tanker * 100.0) if avg90_tanker > 0 else 0.0
        status_code, status_label = classify_status(pct_total)

        meta = CHOKEPOINT_META.get(name, {
            "tr": name,
            "lat": 20.0,
            "lon": 20.0,
            "cargo": "Küresel Deniz Ticareti Koridoru",
        })

        chokepoints.append({
            "id": name.lower().replace(" ", "-"),
            "nameEn": name,
            "nameTr": meta["tr"],
            "lat": meta["lat"],
            "lon": meta["lon"],
            "cargo": meta["cargo"],
            "latestDate": last_date,
            "latestTotal": series[-1]["total"],
            "latestTanker": series[-1]["tanker"],
            "latestContainer": series[-1]["container"],
            "latestCapacity": series[-1]["capacity"],
            "avg7Total": round(avg7_total, 1),
            "avg90Total": round(avg90_total, 1),
            "pctChange7v90": round(pct_total, 1),
            "avg7Tanker": round(avg7_tanker, 1),
            "avg90Tanker": round(avg90_tanker, 1),
            "tankerPctChange": round(pct_tanker, 1),
            "status": status_code,
            "statusLabel": status_label,
            "trend30": series[-30:],
        })

    # Sort: critical stress first, then biggest absolute anomaly
    rank_order = {"CRITICAL_STRESS": 0, "ELEVATED_STRESS": 1, "REROUTING_SPIKE": 2, "NORMAL": 3}
    chokepoints.sort(key=lambda c: (rank_order.get(c["status"], 9), c["pctChange7v90"]))

    now_utc = datetime.datetime.now(datetime.timezone.utc)
    now_tsi = now_utc + datetime.timedelta(hours=3)

    energy_fx = fetch_energy_fx_band()

    payload = {
        "schemaVersion": "1.1",
        "source": "IMF PortWatch (UN Global Platform AIS Satellite Data)",
        "sourceUrl": "https://portwatch.imf.org/",
        "updatedAtUtc": now_utc.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "updatedAtTsi": now_tsi.strftime("%d.%m.%Y %H:%M UTC+3"),
        "latestObservationDate": latest_data_date,
        "scheduleTsi": "Her gün 08:15 TSİ (05:15 UTC)",
        "energyFx": energy_fx,
        "summary": {
            "totalChokepoints": len(chokepoints),
            "criticalStress": sum(1 for c in chokepoints if c["status"] == "CRITICAL_STRESS"),
            "elevatedStress": sum(1 for c in chokepoints if c["status"] == "ELEVATED_STRESS"),
            "reroutingSpike": sum(1 for c in chokepoints if c["status"] == "REROUTING_SPIKE"),
            "normal": sum(1 for c in chokepoints if c["status"] == "NORMAL"),
        },
        "chokepoints": chokepoints,
    }

    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    DATA_FILE.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[OK] PortWatch updated: chokepoints={len(chokepoints)} latest_obs={latest_data_date} critical={payload['summary']['criticalStress']}")
    for c in chokepoints[:8]:
        print(f"  - {c['nameTr']} ({c['latestDate']}): 7g={c['avg7Total']} vs 90g={c['avg90Total']} ({c['pctChange7v90']:+.1f}%) [{c['status']}]")

    if push:
        os.chdir(REPO_ROOT)
        subprocess.run(["git", "add", str(DATA_FILE.relative_to(REPO_ROOT))], check=True)
        diff = subprocess.run(["git", "diff", "--cached", "--quiet"])
        if diff.returncode != 0:
            msg = f"data(chokepoints): IMF PortWatch daily AIS update ({latest_data_date})"
            subprocess.run(["git", "commit", "-m", msg], check=True)
            subprocess.run(["git", "pull", "--rebase", "--autostash", "origin", "main"], check=True)
            subprocess.run(["git", "push", "origin", "main"], check=True)
            print("[OK] Pushed chokepoints to origin/main")
        else:
            print("[OK] No chokepoint diff to push")


if __name__ == "__main__":
    no_push = "--no-push" in sys.argv
    run(push=not no_push)
