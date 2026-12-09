#!/usr/bin/env python3
"""
Yayınlanmış Külliyat FTS5 Veritabanı & Karargah Senkronizasyonu
- Yayındaki TÜM özel dosyaları (status="published"), tüm günlük brifingleri (content/raporlar/*.md),
  canlı radar akışını (content/radar-feed/feed.json) ve canlı narkotrafik akışını
  SQLite FTS5 (unicode61) veritabanına işler.
- Yeni bir içerik yayınlanmadan önce <5ms hızında mükerrer/konu kontrolü yapılmasını sağlar.
- Windows'ta Karargah Hafıza Merkezi'ne (E:\T2SAIM_NEXUS_MIRROR\0000_A_Karargah\01_HAFIZA_MIMARILERI\PUBLISHED_CORPUS_FTS5.sqlite)
  otomatik ayna kopyası alır (Dual-Mirror).

Kullanım:
  python scripts/sync_published_fts5.py
  python scripts/sync_published_fts5.py --query "mersin kokain kripto"
"""
from datetime import datetime, timezone
import glob
import hashlib
import html as html_lib
import json
import os
from pathlib import Path
import re
import shutil
import sqlite3
import sys

REPO_ROOT = Path(__file__).resolve().parent.parent
CONTENT_DIR = REPO_ROOT / "content"
PUBLIC_DIR = REPO_ROOT / "public"
SCHEDULE_PATH = CONTENT_DIR / "special-schedule.json"
RADAR_FEED_PATH = CONTENT_DIR / "radar-feed" / "feed.json"
NARKO_LIVE_PATH = PUBLIC_DIR / "data" / "narkotrafik-live.json"

LOCAL_DB = (
    Path("/home/tarka/daily-intel/private_intel/published_corpus_fts5.sqlite")
    if os.name != "nt" and Path("/home/tarka/daily-intel").exists()
    else REPO_ROOT.parent / "local_archive" / "published_corpus_fts5.sqlite"
)
KARARGAH_MIRROR_DB = Path(
    r"E:\T2SAIM_NEXUS_MIRROR\0000_A_Karargah\01_HAFIZA_MIMARILERI\PUBLISHED_CORPUS_FTS5.sqlite"
)


def strip_html(raw: str) -> str:
    txt = re.sub(r"<!--.*?-->", " ", raw, flags=re.S)
    txt = re.sub(r"<(script|style|noscript|svg)[^>]*>.*?</\1>", " ", txt, flags=re.S | re.I)
    txt = re.sub(r"<[^>]+>", " ", txt)
    txt = html_lib.unescape(txt)
    return re.sub(r"\s+", " ", txt).strip()


def init_db(db_path: Path) -> sqlite3.Connection:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path))
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS published_docs (
            doc_id TEXT PRIMARY KEY,
            doc_type TEXT NOT NULL,
            slug TEXT NOT NULL,
            publish_date TEXT,
            route TEXT,
            title TEXT NOT NULL,
            summary TEXT,
            body TEXT,
            sources_json TEXT,
            sha256 TEXT,
            word_count INTEGER DEFAULT 0,
            synced_utc TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE VIRTUAL TABLE IF NOT EXISTS published_docs_fts USING fts5(
            doc_id UNINDEXED,
            doc_type UNINDEXED,
            publish_date UNINDEXED,
            route UNINDEXED,
            title,
            summary,
            body,
            tokenize='unicode61'
        )
        """
    )
    return conn


def collect_documents(now_iso: str) -> list[dict]:
    docs: list[dict] = []

    # 1. Yayınlanmış Özel Dosyalar (status == "published")
    if SCHEDULE_PATH.is_file():
        schedule = json.loads(SCHEDULE_PATH.read_text(encoding="utf-8"))
        for it in schedule:
            if it.get("status") != "published":
                continue
            slug = it.get("slug", "")
            rel_file = (it.get("file") or "").lstrip("/")
            fpath = PUBLIC_DIR / rel_file if rel_file else None
            body = ""
            sha = ""
            if fpath and fpath.is_file():
                raw_bytes = fpath.read_bytes()
                sha = hashlib.sha256(raw_bytes).hexdigest()[:16]
                body = strip_html(raw_bytes.decode("utf-8", errors="replace"))
            else:
                sha = hashlib.sha256(slug.encode("utf-8")).hexdigest()[:16]
            docs.append({
                "doc_id": f"special:{slug}",
                "doc_type": "special_dossier",
                "slug": slug,
                "publish_date": it.get("publishDate", ""),
                "route": it.get("route", f"/ozel-konular/{slug}"),
                "title": it.get("title", slug),
                "summary": it.get("summary", ""),
                "body": body,
                "sources_json": json.dumps([it.get("route", "")], ensure_ascii=False),
                "sha256": sha,
                "word_count": len(body.split()),
                "synced_utc": now_iso,
            })

    # 2. Tüm Günlük Stratejik Brifingler (content/raporlar/*.md)
    for rf in sorted(glob.glob(str(CONTENT_DIR / "raporlar" / "*.md"))):
        p = Path(rf)
        bn = p.stem
        raw = p.read_text(encoding="utf-8", errors="replace")
        body = re.sub(r"[#*`>|]+", " ", raw)
        body = re.sub(r"\s+", " ", body).strip()
        sha = hashlib.sha256(raw.encode("utf-8")).hexdigest()[:16]
        docs.append({
            "doc_id": f"briefing:{bn}",
            "doc_type": "daily_briefing",
            "slug": bn,
            "publish_date": bn[:10],
            "route": f"/rapor/{bn}" if re.match(r"^\d{4}-\d{2}-\d{2}$", bn) else "/",
            "title": f"Günlük Stratejik Brifing ({bn})",
            "summary": body[:320],
            "body": body,
            "sources_json": "[]",
            "sha256": sha,
            "word_count": len(body.split()),
            "synced_utc": now_iso,
        })

    # 3. Canlı Radar Akışı (content/radar-feed/feed.json)
    if RADAR_FEED_PATH.is_file():
        rf_data = json.loads(RADAR_FEED_PATH.read_text(encoding="utf-8"))
        for it in rf_data.get("items") or []:
            iid = str(it.get("id") or "")
            if not iid:
                continue
            title = it.get("title", "")
            summary = it.get("summary", "")
            corridors = ", ".join(it.get("corridors") or [])
            body = f"{title}. {summary}. Koridorlar: {corridors}".strip()
            sha = hashlib.sha256(body.encode("utf-8")).hexdigest()[:16]
            docs.append({
                "doc_id": f"radar:{iid}",
                "doc_type": "radar_signal",
                "slug": iid,
                "publish_date": (it.get("publishedAt") or "")[:10],
                "route": "/radar-akisi",
                "title": title,
                "summary": summary[:320],
                "body": body,
                "sources_json": json.dumps(it.get("sources") or [], ensure_ascii=False),
                "sha256": sha,
                "word_count": len(body.split()),
                "synced_utc": now_iso,
            })

    # 4. Canlı Narkotrafik Dilimi (public/data/narkotrafik-live.json)
    if NARKO_LIVE_PATH.is_file():
        nl_data = json.loads(NARKO_LIVE_PATH.read_text(encoding="utf-8"))
        for ev in nl_data.get("events") or []:
            url = ev.get("sourceUrl", "")
            title = ev.get("title", "")
            if not title:
                continue
            eid = hashlib.sha256(f"{url}|{title}".encode("utf-8")).hexdigest()[:14]
            summary = ev.get("summary", "")
            body = f"{title}. {summary}. Kurum: {ev.get('agency', '')}. Kategori: {ev.get('category', '')}".strip()
            docs.append({
                "doc_id": f"narko_live:{eid}",
                "doc_type": "narko_live_event",
                "slug": eid,
                "publish_date": ev.get("date", ""),
                "route": "/ozel-konular/kuresel-narkotrafik-rota-ve-kara-para-radari",
                "title": title,
                "summary": summary[:320],
                "body": body,
                "sources_json": json.dumps([url] if url else [], ensure_ascii=False),
                "sha256": eid,
                "word_count": len(body.split()),
                "synced_utc": now_iso,
            })

    return docs


def sync_fts5() -> None:
    now_iso = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    docs = collect_documents(now_iso)
    conn = init_db(LOCAL_DB)

    # Upsert tüm kayıtlar (tarihsel radar sinyalleri de kalıcı birikir, özel dosyalar güncellenir)
    for d in docs:
        conn.execute(
            """
            INSERT INTO published_docs
              (doc_id, doc_type, slug, publish_date, route, title, summary, body, sources_json, sha256, word_count, synced_utc)
            VALUES
              (:doc_id, :doc_type, :slug, :publish_date, :route, :title, :summary, :body, :sources_json, :sha256, :word_count, :synced_utc)
            ON CONFLICT(doc_id) DO UPDATE SET
              publish_date=excluded.publish_date,
              route=excluded.route,
              title=excluded.title,
              summary=excluded.summary,
              body=excluded.body,
              sources_json=excluded.sources_json,
              sha256=excluded.sha256,
              word_count=excluded.word_count,
              synced_utc=excluded.synced_utc
            """,
            d,
        )

    # FTS5 tablosunu atomik olarak yenile
    conn.execute("DELETE FROM published_docs_fts;")
    conn.execute(
        """
        INSERT INTO published_docs_fts (doc_id, doc_type, publish_date, route, title, summary, body)
        SELECT doc_id, doc_type, publish_date, route, title, summary, body FROM published_docs
        """
    )
    conn.commit()

    counts = dict(
        conn.execute("SELECT doc_type, COUNT(*) FROM published_docs GROUP BY doc_type").fetchall()
    )
    total = sum(counts.values())
    conn.close()

    mirrored = False
    if os.name == "nt" and KARARGAH_MIRROR_DB.parent.is_dir():
        shutil.copy2(LOCAL_DB, KARARGAH_MIRROR_DB)
        mirrored = True

    print(
        f"[OK] PUBLISHED_FTS5_SYNC | TOTAL_DOCS={total} | BREAKDOWN={counts} | "
        f"LOCAL_DB={LOCAL_DB} ({LOCAL_DB.stat().st_size:,} B) | KARARGAH_MIRROR={mirrored}"
    )


def search_fts5(query: str, limit: int = 8) -> None:
    if not LOCAL_DB.is_file():
        print("[ERR] FTS5 DB henüz oluşturulmamış.", file=sys.stderr)
        sys.exit(1)
    conn = sqlite3.connect(str(LOCAL_DB))
    tokens = [re.sub(r"[^\wçğıöşüÇĞİÖŞÜ]", "", t) for t in query.split() if len(t) >= 2]
    fts_q = " OR ".join(f'"{t}"*' for t in tokens) if tokens else query
    rows = conn.execute(
        """
        SELECT doc_id, doc_type, publish_date, route, title,
               snippet(published_docs_fts, 6, '[', ']', '...', 18)
        FROM published_docs_fts
        WHERE published_docs_fts MATCH ?
        ORDER BY bm25(published_docs_fts)
        LIMIT ?
        """,
        (fts_q, limit),
    ).fetchall()
    conn.close()
    print(f"FTS5_HITS={len(rows)} | QUERY={query}")
    for r in rows:
        print(f"  - [{r[1]} | {r[2]}] {r[4]} ({r[3]})\n      {r[5]}")


if __name__ == "__main__":
    if "--query" in sys.argv:
        idx = sys.argv.index("--query")
        if idx + 1 < len(sys.argv):
            search_fts5(sys.argv[idx + 1])
            sys.exit(0)
    sync_fts5()
