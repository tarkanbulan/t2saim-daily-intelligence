#!/usr/bin/env python3
"""
Yayın Envanteri & Mükerrer Yayın Önleyici (Dedup & Zero-Leak Gate)
- Şu ana kadar yayınlanmış tüm özel dosyaların (status="published") tam envanterini
  çıkarır (SHA-256 + temiz metin token kümesi + trigram/kelime örtüşme parmak izi).
- Bekleyen (status="scheduled") tüm dosyaları veya --candidate <html_yolu> ile verilen
  yeni bir adayı yayınlanmış envanterle (ve kendi aralarında) karşılaştırır.
- Sentetik skor üretmez; yalnızca gerçek Jaccard / örtüşme oranı ve SHA-256 karşılaştırır.
- Çıktı: local_archive/published_inventory.json ve local_archive/PUBLISH_INVENTORY_AND_DEDUP_REPORT.md
"""
from collections import Counter
from datetime import datetime
import hashlib
import html as html_lib
import json
import math
from pathlib import Path
import re
import sys

REPO_ROOT = Path(__file__).resolve().parent.parent
SCHEDULE_FILE = REPO_ROOT / "content" / "special-schedule.json"
PUBLIC_DIR = REPO_ROOT / "public"
ARCHIVE_DIR = REPO_ROOT.parent / "local_archive"
INV_JSON = ARCHIVE_DIR / "published_inventory.json"
REPORT_MD = ARCHIVE_DIR / "PUBLISH_INVENTORY_AND_DEDUP_REPORT.md"

STOPWORDS = {
    "ve", "ile", "bir", "bu", "da", "de", "için", "olarak", "daha", "çok", "en",
    "gibi", "ise", "veya", "ya", "hem", "ancak", "fakat", "ama", "çünkü", "olan",
    "olduğu", "üzere", "kadar", "göre", "sonra", "önce", "karşı", "arasında",
    "tarafından", "üzerinden", "üzerinde", "ilgili", "kapsamında", "the", "and",
    "of", "in", "to", "for", "on", "with", "from", "that", "this", "is", "are",
    "by", "as", "at", "be", "or", "an", "it", "html", "body", "div", "span",
    "class", "style", "font", "color", "px", "rem", "rgba", "var", "true", "false",
}

LEAK_RE = re.compile(
    r"(T2SAIM|Silvana|LM-[1-4]|DOLGAP|BUNCH|SPOCK|HERMES|SENTINELA|RUFLO|MCMC|"
    r"Daubert|HardVeto|EFMI|Soddy|\bZTJ\b|\bIUY\b|\bSST\b|ACH\+\+|ACH\+|"
    r"Kara Madde|V57|\bB-\d{2}\b|TSA-\d+|08_IntelAIM|BlueFront)",
    re.IGNORECASE,
)

PLACEHOLDER_ERR_RE = re.compile(
    r"(sistem hatası oluştuğundan|oturum belleğinde yer almamaktadır|placeholder_todo|lorem ipsum)",
    re.IGNORECASE,
)


def strip_html_to_text(raw_html: str) -> str:
    # script ve style bloklarını tamamen at
    cleaned = re.sub(r"<(script|style|svg)[^>]*>.*?</\1>", " ", raw_html, flags=re.I | re.S)
    cleaned = re.sub(r"<[^>]+>", " ", cleaned)
    cleaned = html_lib.unescape(cleaned)
    return re.sub(r"\s+", " ", cleaned).strip()


def tokenize(text: str) -> list[str]:
    words = re.findall(r"[a-zçğıöşü]{3,}", text.lower())
    return [w for w in words if w not in STOPWORDS]


def cosine_sim(c1: Counter, c2: Counter) -> float:
    if not c1 or not c2:
        return 0.0
    common = set(c1.keys()) & set(c2.keys())
    if not common:
        return 0.0
    dot = sum(c1[k] * c2[k] for k in common)
    n1 = math.sqrt(sum(v * v for v in c1.values()))
    n2 = math.sqrt(sum(v * v for v in c2.values()))
    if n1 == 0 or n2 == 0:
        return 0.0
    return dot / (n1 * n2)


def title_jaccard(t1: str, t2: str) -> float:
    s1 = set(tokenize(t1))
    s2 = set(tokenize(t2))
    if not s1 or not s2:
        return 0.0
    return len(s1 & s2) / len(s1 | s2)


def inspect_entry(entry: dict) -> dict:
    rel = (entry.get("file") or "").lstrip("/")
    fpath = PUBLIC_DIR / rel if rel else None
    exists = bool(fpath and fpath.is_file())
    sha256 = ""
    word_count = 0
    leaks = []
    tf = Counter()
    top_terms = []

    if exists:
        raw_bytes = fpath.read_bytes()
        sha256 = hashlib.sha256(raw_bytes).hexdigest()[:16]
        text = strip_html_to_text(raw_bytes.decode("utf-8", errors="replace"))
        toks = tokenize(text)
        word_count = len(toks)
        tf = Counter(toks)
        top_terms = [w for w, _ in tf.most_common(12)]
        leaks = sorted({m.group(0) for m in LEAK_RE.finditer(text)})
        placeholders = sorted({m.group(0) for m in PLACEHOLDER_ERR_RE.finditer(text)})
    else:
        placeholders = []

    return {
        "slug": entry.get("slug", ""),
        "publishDate": entry.get("publishDate", ""),
        "status": entry.get("status", "unknown"),
        "title": entry.get("title", ""),
        "summary": entry.get("summary", ""),
        "file": entry.get("file", ""),
        "exists": exists,
        "sha256": sha256,
        "wordCount": word_count,
        "topTerms": top_terms,
        "leaks": leaks,
        "placeholders": placeholders,
        "_tf": tf,
    }


def classify(cos_val: float, same_hash: bool) -> str:
    if same_hash or cos_val >= 0.85:
        return "EXACT_DUPLICATE"
    if cos_val >= 0.50:
        return "HIGH_OVERLAP_REVIEW"
    if cos_val >= 0.35:
        return "MODERATE_OVERLAP"
    return "UNIQUE_CLEAR"


def run_audit(candidate_path: str | None = None, strict: bool = False, published_only: bool = False):
    schedule = json.loads(SCHEDULE_FILE.read_text(encoding="utf-8"))
    inspected = [inspect_entry(e) for e in schedule]

    published = [x for x in inspected if x["status"] == "published"]
    scheduled = [] if published_only else [x for x in inspected if x["status"] != "published"]

    # Opsiyonel harici aday HTML
    if candidate_path:
        cp = Path(candidate_path)
        if not cp.is_file():
            print(f"[ERR] Aday dosya bulunamadı: {cp}", file=sys.stderr)
            sys.exit(1)
        raw_bytes = cp.read_bytes()
        text = strip_html_to_text(raw_bytes.decode("utf-8", errors="replace"))
        toks = tokenize(text)
        tf = Counter(toks)
        cand = {
            "slug": cp.stem,
            "publishDate": "CANDIDATE",
            "status": "candidate",
            "title": cp.stem,
            "summary": "",
            "file": str(cp),
            "exists": True,
            "sha256": hashlib.sha256(raw_bytes).hexdigest()[:16],
            "wordCount": len(toks),
            "topTerms": [w for w, _ in tf.most_common(12)],
            "leaks": sorted({m.group(0) for m in LEAK_RE.finditer(text)}),
            "placeholders": sorted({m.group(0) for m in PLACEHOLDER_ERR_RE.finditer(text)}),
            "_tf": tf,
        }
        scheduled = [cand]

    # 1) Bekleyenleri Yayınlanmış Envanterle Karşılaştır
    comparisons = []
    for item in scheduled:
        best_pub = None
        best_cos = -1.0
        same_hash = False
        for pub in published:
            if item["sha256"] and item["sha256"] == pub["sha256"]:
                same_hash = True
            c = cosine_sim(item["_tf"], pub["_tf"])
            if c > best_cos:
                best_cos = c
                best_pub = pub

        # Kendi aralarındaki en yakın bekleyen (scheduled-vs-scheduled mükerrer kontrolü)
        best_sched = None
        best_sched_cos = -1.0
        for other in scheduled:
            if other["slug"] == item["slug"]:
                continue
            c = cosine_sim(item["_tf"], other["_tf"])
            if c > best_sched_cos:
                best_sched_cos = c
                best_sched = other

        verdict = classify(best_cos, same_hash)
        comparisons.append({
            "slug": item["slug"],
            "publishDate": item["publishDate"],
            "title": item["title"],
            "exists": item["exists"],
            "wordCount": item["wordCount"],
            "leaks": item["leaks"],
            "placeholders": item.get("placeholders", []),
            "verdict": verdict,
            "closestPublishedSlug": best_pub["slug"] if best_pub else "",
            "closestPublishedCosine": round(best_cos, 3) if best_cos >= 0 else 0.0,
            "sameHashAsPublished": same_hash,
            "closestScheduledSlug": best_sched["slug"] if best_sched else "",
            "closestScheduledCosine": round(best_sched_cos, 3) if best_sched_cos >= 0 else 0.0,
        })

    # 2) Envanter JSON kaydı (yalnızca published)
    ARCHIVE_DIR.mkdir(parents=True, exist_ok=True)
    pub_clean = [{k: v for k, v in p.items() if not k.startswith("_")} for p in published]
    INV_JSON.write_text(
        json.dumps(
            {
                "generatedAt": datetime.now().isoformat(timespec="seconds"),
                "publishedCount": len(pub_clean),
                "scheduledCount": len(comparisons),
                "publishedInventory": pub_clean,
                "candidateComparisons": comparisons,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    # 3) Markdown Raporu
    counts = Counter(c["verdict"] for c in comparisons)
    lines = [
        f"# Yayın Envanteri & Mükerrer Yayın Denetim Raporu ({datetime.now().strftime('%Y-%m-%d %H:%M')})",
        "",
        f"- **Yayınlanmış Envanter (`published`):** `{len(published)}` dosya",
        f"- **Karşılaştırılan Aday (`scheduled` / candidate):** `{len(comparisons)}` dosya",
        f"- **Özet Dağılım:** `UNIQUE_CLEAR={counts['UNIQUE_CLEAR']}` | `MODERATE_OVERLAP={counts['MODERATE_OVERLAP']}` | `HIGH_OVERLAP_REVIEW={counts['HIGH_OVERLAP_REVIEW']}` | `EXACT_DUPLICATE={counts['EXACT_DUPLICATE']}`",
        "",
        "## Aday Dosyalar vs. Yayınlanmış Envanter (Cosine Metin Benzerliği & Sızıntı Denetimi)",
        "",
        "| Tarih | Aday (`slug`) | Kelime | En Yakın Yayında Dosya | Benzerlik | Karar | Sızıntı | En Yakın Bekleyen |",
        "|---|---|---:|---|---:|---|---|---|",
    ]
    for c in sorted(comparisons, key=lambda x: (-x["closestPublishedCosine"], x["publishDate"])):
        leak_str = "TEMİZ (0)" if not c["leaks"] else f"UYARI: {','.join(c['leaks'][:3])}"
        sched_str = f"`{c['closestScheduledSlug']}` ({c['closestScheduledCosine']:.2f})" if c["closestScheduledSlug"] else "—"
        lines.append(
            f"| {c['publishDate']} | `{c['slug']}` | {c['wordCount']} | `{c['closestPublishedSlug']}` | "
            f"{c['closestPublishedCosine']:.2f} | **{c['verdict']}** | {leak_str} | {sched_str} |"
        )

    REPORT_MD.write_text("\n".join(lines) + "\n", encoding="utf-8")

    # Konsol Özeti
    print(f"DEDUP_AUDIT_OK | PUBLISHED={len(published)} | COMPARED={len(comparisons)} | VERDICTS={dict(counts)}")
    print("=== YUKSEK ORTUSME / MUKERRER RISKI (>=0.50) ===")
    for c in comparisons:
        if c["closestPublishedCosine"] >= 0.50 or c["sameHashAsPublished"]:
            print(f"  [!] {c['slug']} <-> PUB:{c['closestPublishedSlug']} (cos={c['closestPublishedCosine']:.2f}, leaks={len(c['leaks'])})")
    print("=== BEKLEYENLER ARASI YUKSEK ORTUSME (>=0.55) ===")
    seen_pairs = set()
    for c in comparisons:
        if c["closestScheduledCosine"] >= 0.55:
            pair = tuple(sorted([c["slug"], c["closestScheduledSlug"]]))
            if pair not in seen_pairs:
                seen_pairs.add(pair)
                print(f"  [~] {pair[0]} <-> {pair[1]} (cos={c['closestScheduledCosine']:.2f})")
    print("=== SIZINTI UYARISI OLAN BEKLEYENLER ===")
    for c in comparisons:
        if c["leaks"]:
            print(f"  [LEAK] {c['slug']}: {c['leaks']}")
    print("=== EN OZGUN / YAYINA EN TEMIZ ADAYLAR (cos<0.35, leaks=0) ===")
    for c in sorted(comparisons, key=lambda x: x["closestPublishedCosine"]):
        if c["closestPublishedCosine"] < 0.35 and not c["leaks"] and not c.get("placeholders") and c["exists"]:
            print(f"  [OK] {c['publishDate']} | {c['slug']} (max_pub_cos={c['closestPublishedCosine']:.2f}, words={c['wordCount']})")

    # Yayındaki dosyalarda sızıntı veya bozuk şablon uyarısı denetimi
    pub_leaks = [(p["slug"], p["leaks"]) for p in published if p["leaks"]]
    pub_placeholders = [(p["slug"], p.get("placeholders", [])) for p in published if p.get("placeholders")]
    if pub_leaks:
        print(f"=== [VETO] YAYINDAKI DOSYALARDA SIZINTI: {pub_leaks} ===", file=sys.stderr)
    if pub_placeholders:
        print(f"=== [WARN] YAYINDAKI DOSYALARDA BOS/HATA SABLONU: {pub_placeholders} ===", file=sys.stderr)

    if strict:
        if pub_leaks:
            sys.exit(2)
        if pub_placeholders:
            sys.exit(4)
        if candidate_path and comparisons:
            cand_res = comparisons[0]
            if cand_res["leaks"]:
                print(f"[VETO] Aday dosyada sızıntı tespit edildi: {cand_res['leaks']}", file=sys.stderr)
                sys.exit(2)
            if cand_res["verdict"] in ("EXACT_DUPLICATE", "HIGH_OVERLAP_REVIEW"):
                print(
                    f"[VETO] Aday dosya mükerrer/yüksek örtüşme: {cand_res['verdict']} "
                    f"({cand_res['closestPublishedSlug']} cos={cand_res['closestPublishedCosine']})",
                    file=sys.stderr,
                )
                sys.exit(3)
            if cand_res.get("placeholders"):
                print(f"[VETO] Aday dosyada bozuk/hata şablonu tespit edildi: {cand_res['placeholders']}", file=sys.stderr)
                sys.exit(4)


if __name__ == "__main__":
    cand_arg = None
    if "--candidate" in sys.argv:
        idx = sys.argv.index("--candidate")
        if idx + 1 < len(sys.argv):
            cand_arg = sys.argv[idx + 1]
    strict_flag = "--strict" in sys.argv
    pub_only_flag = "--check-published-only" in sys.argv
    run_audit(cand_arg, strict=strict_flag, published_only=pub_only_flag)
