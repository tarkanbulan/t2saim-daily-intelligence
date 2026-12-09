#!/usr/bin/env python3
"""
Birleşik Uçtan Uca İstihbarat & Yayın Hattı Orkestratörü (Unified Pipeline)
Bağlı 6 Halka: #8 (MV3 Relay) + #7 (5+2 Füzyon) -> #6 (Dedup/Zero-Leak Kapı) ->
               #4 (Canlı Narkotrafik Radarı) -> #5 (Otomatik WA + 9:16 PNG) ->
               #2 (Yayınlanmış-İçerik Kilitli Okur DZV Asistanı)

Kullanım:
  python scripts/run_unified_intel_pipeline.py                  # Lokal tam akış (push yok)
  python scripts/run_unified_intel_pipeline.py --with-private   # + repo dışı özel katman
  python scripts/run_unified_intel_pipeline.py --push           # + atomik git push -> Vercel
  python scripts/run_unified_intel_pipeline.py --skip-fusion --candidate public/special/yeni.html
"""
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time

REPO_ROOT = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = REPO_ROOT / "scripts"
FEED_FILE = REPO_ROOT / "content" / "radar-feed" / "feed.json"
NARKO_LIVE_FILE = REPO_ROOT / "public" / "data" / "narkotrafik-live.json"
PARALLEL_LINES_FILE = REPO_ROOT / "public" / "data" / "parallel-lines-live.json"
PUBLISHED_INDEX_FILE = REPO_ROOT / "content" / "published-index.json"

LEAK_RE = re.compile(
    r"(T2SAIM|Silvana|LM-[1-4]|DOLGAP|BUNCH|SPOCK|HERMES|SENTINELA|RUFLO|MCMC|"
    r"Daubert|HardVeto|EFMI|Soddy|\bZTJ\b|\bIUY\b|\bSST\b|ACH\+\+|ACH\+|"
    r"Kara Madde|V57|\bB-\d{2}\b|TSA-\d+|08_IntelAIM|BlueFront|Analitik Kesişimi)",
    re.IGNORECASE,
)


def run_step(name: str, cmd: list[str]) -> float:
    t0 = time.monotonic()
    print(f"\n=== [{name}] START ===")
    proc = subprocess.run(cmd, cwd=str(REPO_ROOT))
    dt = round(time.monotonic() - t0, 2)
    if proc.returncode != 0:
        print(f"=== [{name}] VETO / FAILED (exit={proc.returncode}, {dt}s) ===", file=sys.stderr)
        sys.exit(proc.returncode)
    print(f"=== [{name}] OK ({dt}s) ===")
    return dt


def verify_artifacts() -> dict:
    report = {}
    for label, path in [
        ("radar_feed", FEED_FILE),
        ("narko_live", NARKO_LIVE_FILE),
        ("parallel_lines", PARALLEL_LINES_FILE),
        ("published_index", PUBLISHED_INDEX_FILE),
    ]:
        if not path.is_file():
            print(f"[VETO] Beklenen çıktı dosyası yok: {path}", file=sys.stderr)
            sys.exit(5)
        raw = path.read_text(encoding="utf-8")
        leaks = sorted(set(LEAK_RE.findall(raw)))
        if leaks:
            print(f"[VETO] ZERO-LEAK İHLALİ ({label}): {leaks}", file=sys.stderr)
            sys.exit(2)
        data = json.loads(raw)
        if label == "radar_feed":
            report[label] = {
                "items": len(data.get("items") or []),
                "updatedAt": data.get("updatedAt"),
                "leaks": 0,
            }
        elif label == "narko_live":
            report[label] = {
                "events": len(data.get("events") or []),
                "updatedAt": data.get("updatedAt"),
                "leaks": 0,
            }
        elif label == "parallel_lines":
            report[label] = {
                "uniqueSignals": data.get("uniqueSignals", 0),
                "tripleCountries": len(data.get("tripleIntersectionCountries") or []),
                "leaks": 0,
            }
        elif label == "published_index":
            report[label] = {
                "publishedSpecials": data.get("publishedSpecialCount", 0),
                "liveRadarItems": data.get("liveRadarItemCount", 0),
                "chunks": data.get("chunkCount", 0),
                "leaks": 0,
            }
    return report


def main() -> None:
    t_all = time.monotonic()
    args = sys.argv[1:]
    do_push = "--push" in args
    with_private = "--with-private" in args
    skip_fusion = "--skip-fusion" in args
    candidate = None
    if "--candidate" in args:
        idx = args.index("--candidate")
        if idx + 1 < len(args):
            candidate = args[idx + 1]

    # 1. Halka #7 + #8: Çok Katmanlı OSINT Füzyon + 3 Paralel Küresel Hat (AIRCOP × CCP × goAML)
    if not skip_fusion:
        fusion_cmd = [sys.executable, str(SCRIPTS_DIR / "run_multilayer_osint_fusion.py")]
        if with_private:
            fusion_cmd.append("--with-private")
        run_step("STAGE 1A/5: #7+#8 Multilayer Fusion + Live Narko Export", fusion_cmd)
        run_step(
            "STAGE 1B/5: 3-Parallel Global Lines (AIRCOP x CCP x goAML)",
            [sys.executable, str(SCRIPTS_DIR / "run_parallel_global_lines.py"), "--days", "14"],
        )

    # 2. Halka #6: Yayın Envanteri, Mükerrerlik, Sızıntı & Şablon Denetim Kapısı (--strict)
    dedup_cmd = [sys.executable, str(SCRIPTS_DIR / "check_publish_dedup.py"), "--strict"]
    if candidate:
        dedup_cmd.extend(["--candidate", candidate])
    else:
        dedup_cmd.append("--check-published-only")
    run_step("STAGE 2/4: #6 Dedup + Zero-Leak + Placeholder Gate", dedup_cmd)

    # 3. Halka #2: Yayınlanmış Özel Dosyalar (#4+#5) + Canlı Radar (#7+#8) -> Okur DZV İndeksi
    run_step(
        "STAGE 3/5: #2 Reader DZV Published Index Sync",
        [sys.executable, str(SCRIPTS_DIR / "build_published_index.py")],
    )

    # 4. Karargah Yayınlanmış Külliyat FTS5 Veritabanı Senkronizasyonu (Dual-Mirror)
    run_step(
        "STAGE 4/5: Published Corpus FTS5 + Karargah Mirror Sync",
        [sys.executable, str(SCRIPTS_DIR / "sync_published_fts5.py")],
    )

    # 5. Son Çıktı & Stoa Kurulu Veto Doğrulaması
    summary = verify_artifacts()
    total_sec = round(time.monotonic() - t_all, 2)
    print(f"\n[PIPELINE_VERIFIED] ELAPSED={total_sec}s | SUMMARY={json.dumps(summary, ensure_ascii=False)}")

    if do_push:
        now_tsi = datetime.now(timezone.utc) + timedelta(hours=3)
        stage_paths = [
            str(FEED_FILE.relative_to(REPO_ROOT)),
            str(NARKO_LIVE_FILE.relative_to(REPO_ROOT)),
            str(PARALLEL_LINES_FILE.relative_to(REPO_ROOT)),
            str(PUBLISHED_INDEX_FILE.relative_to(REPO_ROOT)),
        ]
        git_base = ["git", "-c", "http.sslBackend=openssl"] if os.name == "nt" else ["git"]
        subprocess.run(git_base + ["add"] + stage_paths, cwd=str(REPO_ROOT), check=True)
        diff = subprocess.run(git_base + ["diff", "--cached", "--quiet"], cwd=str(REPO_ROOT))
        if diff.returncode != 0:
            msg = f"data(pipeline): unified OSINT fusion + narko-live + DZV index ({now_tsi.strftime('%Y-%m-%d %H:%M TSI')})"
            subprocess.run(git_base + ["commit", "-m", msg], cwd=str(REPO_ROOT), check=True)
            subprocess.run(
                git_base + ["pull", "--rebase", "--autostash", "origin", "main"],
                cwd=str(REPO_ROOT),
                check=True,
            )
            subprocess.run(git_base + ["push", "origin", "main"], cwd=str(REPO_ROOT), check=True)
            print("[OK] Unified pipeline artifacts pushed to origin/main")
        else:
            print("[OK] No unified pipeline diff to push")


if __name__ == "__main__":
    main()
