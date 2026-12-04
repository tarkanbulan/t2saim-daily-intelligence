import os
import re
import json
import glob
from html import unescape

WEB_ROOT = r"e:\Tarkan_Analiz\Verity_USS_Spce_Ship\kAPTAN_tARCO_aREA\Dailly_Intelligence\web"
CONTENT_DIR = os.path.join(WEB_ROOT, "content")
PUBLIC_DIR = os.path.join(WEB_ROOT, "public")
SCHEDULE_PATH = os.path.join(CONTENT_DIR, "special-schedule.json")
OUT_PATH = os.path.join(CONTENT_DIR, "published-index.json")

LEAK_PAT = re.compile(
    r"(T2SAIM|Silvana|LM-[1-4]|DOLGAP|BUNCH|SPOCK|HERMES|SENTINELA|RUFLO|MCMC|Daubert|HardVeto|EFMI|Soddy|\bZTJ\b|\bIUY\b|\bSST\b|ACH\+\+|ACH\+|Kara Madde|TSA-\d+|08_IntelAIM|BlueFront)",
    re.I,
)

def sanitize_text(s: str) -> str:
    s = LEAK_PAT.sub("", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s

def strip_html(html: str) -> str:
    # Remove script, style, comments
    html = re.sub(r"<!--.*?-->", " ", html, flags=re.S)
    html = re.sub(r"<(script|style|noscript|svg)[^>]*>.*?</\1>", " ", html, flags=re.S | re.I)
    # Keep block breaks
    html = re.sub(r"</?(h1|h2|h3|h4|p|li|tr|div|section|article|br)[^>]*>", "\n", html, flags=re.I)
    html = re.sub(r"<[^>]+>", " ", html)
    html = unescape(html)
    lines = [re.sub(r"\s+", " ", ln).strip() for ln in html.splitlines()]
    lines = [ln for ln in lines if len(ln) >= 25]
    return "\n".join(lines)

def chunk_text(text: str, max_chars: int = 850, max_chunks: int = 12):
    chunks = []
    buf = ""
    for line in text.splitlines():
        if len(buf) + len(line) + 1 > max_chars:
            if buf.strip():
                chunks.append(sanitize_text(buf))
                if len(chunks) >= max_chunks:
                    return chunks
            buf = line
        else:
            buf = (buf + " " + line).strip() if buf else line
    if buf.strip() and len(chunks) < max_chunks:
        chunks.append(sanitize_text(buf))
    return chunks

def latest_file(folder: str, ext: str):
    files = sorted(glob.glob(os.path.join(folder, f"*.{ext}")))
    return files[-1] if files else None

docs = []

# 1. ONLY status == "published" Special Topics
with open(SCHEDULE_PATH, "r", encoding="utf-8") as f:
    schedule = json.load(f)

published_items = [it for it in schedule if it.get("status") == "published"]
for it in published_items:
    title = sanitize_text(it.get("title", ""))
    summary = sanitize_text(it.get("summary", ""))
    route = it.get("route", "/ozel-konular")
    rel_file = it.get("file", "").lstrip("/")
    html_path = os.path.join(PUBLIC_DIR, rel_file.replace("/", os.sep))
    pub_date = it.get("publishDate", "")

    # Always include summary chunk first
    if summary:
        docs.append({
            "id": f"special:{it['slug']}:0",
            "title": title,
            "route": route,
            "category": "Özel Dosya",
            "date": pub_date,
            "text": f"{title}. {summary}",
        })

    if os.path.isfile(html_path):
        with open(html_path, "r", encoding="utf-8", errors="ignore") as hf:
            raw = hf.read()
        clean = strip_html(raw)
        for idx, ch in enumerate(chunk_text(clean, max_chars=820, max_chunks=10), 1):
            docs.append({
                "id": f"special:{it['slug']}:{idx}",
                "title": title,
                "route": route,
                "category": "Özel Dosya",
                "date": pub_date,
                "text": ch,
            })

# 2. Latest 3 Daily Briefings (raporlar/*.md)
rapor_files = sorted(glob.glob(os.path.join(CONTENT_DIR, "raporlar", "*.md")))[-3:]
for rf in rapor_files:
    bn = os.path.basename(rf).replace(".md", "")
    with open(rf, "r", encoding="utf-8", errors="ignore") as f:
        md = f.read()
    md_clean = re.sub(r"[#*`>|]+", " ", md)
    for idx, ch in enumerate(chunk_text(md_clean, max_chars=850, max_chunks=6), 1):
        docs.append({
            "id": f"rapor:{bn}:{idx}",
            "title": f"Günlük Stratejik Brifing ({bn})",
            "route": f"/rapor/{bn}" if re.match(r"^\d{4}-\d{2}-\d{2}$", bn) else "/",
            "category": "Günlük Brifing",
            "date": bn,
            "text": ch,
        })

# 3. Latest Live Radar Snapshots (chokepoints, interdiction, conflicts, ews)
radar_specs = [
    ("chokepoints", "/bogaz-radari", "Deniz Boğazları Radarı"),
    ("interdiction", "/yaptirim-radari", "Yaptırım ve Hukuk Radarı"),
    ("conflicts", "/catisma-haritasi", "Küresel Çatışma Haritası"),
    ("ews", "/ews-takvim", "23 Ülke Kriz Takvimi"),
]
for sub, route, label in radar_specs:
    lf = latest_file(os.path.join(CONTENT_DIR, sub), "json")
    if not lf:
        continue
    try:
        with open(lf, "r", encoding="utf-8", errors="ignore") as f:
            j = json.load(f)
        # Flatten key readable fields safely
        flat = json.dumps(j, ensure_ascii=False)
        flat = re.sub(r'[{}\[\]"]+', " ", flat)
        flat = sanitize_text(flat)
        for idx in range(0, min(len(flat), 3200), 800):
            docs.append({
                "id": f"radar:{sub}:{idx//800}",
                "title": label,
                "route": route,
                "category": "Canlı Radar",
                "date": os.path.basename(lf).replace(".json", ""),
                "text": flat[idx:idx+800],
            })
    except Exception as e:
        print(f"WARN radar {sub}: {e}")

payload = {
    "generatedAt": "2026-12-04",
    "publishedSpecialCount": len(published_items),
    "chunkCount": len(docs),
    "chunks": docs,
}

with open(OUT_PATH, "w", encoding="utf-8") as f:
    json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))

# Leak audit on output JSON
with open(OUT_PATH, "r", encoding="utf-8") as f:
    out_str = f.read()
leaks = LEAK_PAT.findall(out_str)
print(f"INDEX_BUILT: {OUT_PATH}")
print(f"PUBLISHED_SPECIALS: {len(published_items)} | TOTAL_CHUNKS: {len(docs)} | BYTES: {os.path.getsize(OUT_PATH):,} | LEAKS: {len(leaks)}")
