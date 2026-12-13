#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Merkezi Okur-Dili Temizleyici ve Sıfır-Sızıntı Denetçisi (public_reader_sanitizer.py)

Kamuya açık HTML dosyalarında ve special-schedule.json kayıtlarında iç sistem/metodoloji
kod adlarını ve tekil borsa ticker kodlarını denetler veya anlam kayıpsız okur Türkçesine
dönüştürür.

Kullanım:
  python scripts/public_reader_sanitizer.py audit
  python scripts/public_reader_sanitizer.py revise <dosya_yolu>
"""

from __future__ import annotations

import json
import re
import sys
from html import unescape
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

WEB_ROOT = Path(__file__).resolve().parent.parent
PUBLIC_SPECIAL_DIR = WEB_ROOT / "public" / "special"
SCHEDULE_JSON = WEB_ROOT / "content" / "special-schedule.json"

LEAK_RE = re.compile(
    r"T2SAIM|Silvana|LM-[1-4]|DOLGAP|BUNCH|SPOCK|HERMES|SENTINELA|RUFLO|MCMC|"
    r"Daubert|HardVeto|EFMI|Soddy|\bZTJ\b|\bIUY\b|\bSST\b|ACH\+\+|ACH\+|"
    r"Kara Madde|V57|\bB-\d{2}\b|TSA-\d+|08_IntelAIM|BlueFront|Analitik Kesişimi",
    re.IGNORECASE,
)

TICKER_RE = re.compile(
    r"\b[A-Z0-9]{2,6}\.(?:TR|US|AU|CA|DE|GB|JP|KR|CH|FR|IT|ES|NL|NO|GR|PL|SG|IN|MY|BR|MX|CL|EG)\b"
)

ORDERED_REPLACEMENTS: list[tuple[str, str]] = [
    ("T2SAIM-SR7 v2", "SR7 v2"),
    ("T2SAIM'in ", "Bağımsız Araştırma Konseyi'nin "),
    ("T2SAIM Makro-Adli", "Küresel Makro-Adli"),
    ("T2SAIM çift imzalı", "çift imzalı"),
    ("T2SAIM Karanlık Madde", "Karanlık Madde (NHN)"),
    ("T2SAIM yerel medya", "çok dilli yerel medya"),
    ("BAYESIAN ACH+", "ÇOKLU HİPOTEZ OLASILIK (BAYES)"),
    ("Bayesian ACH+", "Çoklu Hipotez Olasılık (Bayes)"),
    ("ACH++", "Bayes Olasılık"),
    ("ACH+", "Bayes Olasılık"),
    ("LM-4 (Local Media 4 Engines)", "4-Motor Yerel Medya Analizi"),
    ("Korece LM-4 Denetimi", "Korece Yerel Medya Denetimi"),
    ("Arapça LM-4 Medya", "Arapça Yerel Medya"),
    ("DOLGAP", "Kripto-Resmî Kur Makası"),
    ("BUNCH-IV", "Piyasa Köpük Sinyali"),
    ("BUNCH", "Piyasa Köpük Sinyali"),
    ("Kara Madde", "Kayıt Dışı Finansal Akım"),
    ("Daubert FRE 702", "Yüksek Adli Kanıt Standardı"),
    ("Daubert", "Adli Kanıt Standardı"),
    ("HardVeto", "Katı Doğrulama Eşiği"),
    ("MCMC", "Bayesçi Örnekleme"),
    ("SPOCK", "Tutarlılık Denetimi"),
    ("HERMES", "Çok Dilli Tarama"),
    ("SENTINELA", "Bilişsel Söylem Denetimi"),
    ("RUFLO", "Çoklu Uzman Sentezi"),
    ("EFMI", "Finansal Bütünlük Endeksi"),
    ("Soddy", "Fiziksel Ekonomi Ölçütü"),
    ("Analitik Kesişimi", "Çoklu Sensör Kesişimi"),
]


def strip_visible_html(html: str) -> str:
    txt = re.sub(r"<!--.*?-->", " ", html, flags=re.S)
    txt = re.sub(r"<(script|style|noscript|svg)[^>]*>.*?</\1>", " ", txt, flags=re.S | re.I)
    txt = re.sub(r"<[^>]+>", " ", txt)
    return re.sub(r"\s+", " ", unescape(txt)).strip()


def sanitize_public_text(text: str) -> str:
    out = text
    for old, new in ORDERED_REPLACEMENTS:
        out = out.replace(old, new)
    out = re.sub(r"\bLM-[1-4]\b", "4-Motor Yerel Medya", out, flags=re.IGNORECASE)
    out = re.sub(r"\bT2SAIM\b", "Bağımsız Analiz", out, flags=re.IGNORECASE)
    out = re.sub(r"\b(Silvana|V57|08_IntelAIM|BlueFront)\b", "Araştırma Masası", out, flags=re.IGNORECASE)
    out = re.sub(r"\b(ZTJ|IUY|SST)\b", "Sistemik İndikatör", out)
    out = re.sub(r"\bB-\d{2}\b", "Kurumsal Gösterge", out)
    out = re.sub(r"\bTSA-\d+\b", "Doğrulama Kaydı", out, flags=re.IGNORECASE)
    return out


def find_leaks(text: str) -> list[str]:
    return sorted(set(LEAK_RE.findall(text)))


def find_tickers(text: str) -> list[str]:
    return sorted(set(TICKER_RE.findall(text)))


def cmd_audit() -> int:
    sched = json.loads(SCHEDULE_JSON.read_text(encoding="utf-8"))
    published = [it for it in sched if it.get("status") == "published"]

    leak_hits: list[tuple[str, list[str]]] = []
    ticker_hits: list[tuple[str, list[str]]] = []

    sched_raw = json.dumps(published, ensure_ascii=False)
    s_leaks = find_leaks(sched_raw)
    s_ticks = find_tickers(sched_raw)
    if s_leaks:
        leak_hits.append(("special-schedule.json", s_leaks))
    if s_ticks:
        ticker_hits.append(("special-schedule.json", s_ticks))

    for it in published:
        rel = str(it.get("file", "")).lstrip("/")
        fpath = WEB_ROOT / "public" / rel
        if not fpath.is_file():
            leak_hits.append((rel, ["MISSING_FILE"]))
            continue
        raw = fpath.read_text(encoding="utf-8", errors="ignore")
        vis = strip_visible_html(raw)
        leaks = find_leaks(vis)
        ticks = find_tickers(vis)
        if leaks:
            leak_hits.append((rel, leaks))
        if ticks:
            ticker_hits.append((rel, ticks))

    print(
        f"SANITIZER_AUDIT | PUBLISHED={len(published)} | LEAKS={len(leak_hits)} | TICKERS={len(ticker_hits)}"
    )
    for name, hits in leak_hits:
        print(f"  [LEAK] {name}: {hits}")
    for name, hits in ticker_hits:
        print(f"  [TICKER] {name}: {hits}")
    return 2 if (leak_hits or ticker_hits) else 0


def cmd_revise(target_path: Path) -> int:
    if not target_path.is_file():
        print(f"[ERR] Dosya bulunamadı: {target_path}", file=sys.stderr)
        return 1
    raw = target_path.read_text(encoding="utf-8", errors="ignore")
    revised = sanitize_public_text(raw)
    leaks = find_leaks(revised)
    ticks = find_tickers(revised)
    if leaks or ticks:
        print(f"[VETO] Revizyon sonrası sızıntı kaldı ({target_path.name}): leaks={leaks} tickers={ticks}", file=sys.stderr)
        return 2
    target_path.write_text(revised, encoding="utf-8")
    print(f"[OK] REVISED={target_path} | LEAKS=0 | TICKERS=0 | BYTES={len(revised.encode('utf-8'))}")
    return 0


def main() -> int:
    if len(sys.argv) < 2 or sys.argv[1] not in ("audit", "revise"):
        print("Kullanım: python public_reader_sanitizer.py [audit | revise <dosya>]", file=sys.stderr)
        return 1
    if sys.argv[1] == "audit":
        return cmd_audit()
    if len(sys.argv) < 3:
        print("Kullanım: python public_reader_sanitizer.py revise <dosya>", file=sys.stderr)
        return 1
    return cmd_revise(Path(sys.argv[2]))


if __name__ == "__main__":
    raise SystemExit(main())
