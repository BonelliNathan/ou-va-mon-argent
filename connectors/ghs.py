"""ATIH tarifs GHS/GHT — archives CSV officielles (campagne MCO/HAD)."""
from __future__ import annotations
import csv
import json
import zipfile
from pathlib import Path

from .base import Report, RAW, http_get_bytes, now_iso, since_year, stamp_dir
from .registry import register

URLS = {
    2025: "https://www.atih.sante.fr/sites/default/files/content/documents/2025%20-%20ghs_web_20250301_1.zip",
    2026: "https://www.atih.sante.fr/sites/default/files/content/documents/2026%20-%20ghs_web_20260101.zip",
}
ZIP_NAMES = {2025: "ghs_web_20250301.zip", 2026: "ghs_web_20260101.zip"}
OUT = Path(__file__).resolve().parents[1] / "data" / "sante" / "ghs"


def _parse_euro(v):
    if v is None:
        return None
    s = str(v).strip().replace("\u00a0", "").replace(" ", "").replace(",", ".")
    try:
        return float(s)
    except Exception:
        return None


@register("ghs")
def fetch(since: str | None = None):
    """Télécharge les ZIP GHS ATIH et extrait ghs_pub.csv (tarifs €)."""
    day = stamp_dir(RAW, "ghs")
    OUT.mkdir(parents=True, exist_ok=True)
    years = []
    try:
        y0 = since_year(since, 2025)  # --since AAAA : millésimes >= AAAA
        for year, url in URLS.items():
            if year < y0:
                continue
            blob = http_get_bytes(url, timeout=90)
            zname = ZIP_NAMES[year]
            (day / zname).write_bytes(blob)
            target = OUT / zname
            target.write_bytes(blob)
            with zipfile.ZipFile(target) as z:
                raw = z.read("ghs_pub.csv")
            rows = list(csv.DictReader(raw.decode("latin-1").splitlines(), delimiter=";"))
            slim = []
            for r in rows:
                v = _parse_euro(r.get("GHS-PRI"))
                if v is None or v <= 0:
                    continue
                slim.append({
                    "ghs": r.get("GHS-NRO"),
                    "ghm": r.get("GHM-NRO"),
                    "libelle": (r.get("GHS-LIB") or "")[:140],
                    "tarif_eur": v,
                })
            (OUT / f"ghs_pub_{year}_extract.json").write_text(
                json.dumps({"n": len(slim), "source_url": url, "rows": slim}, ensure_ascii=False),
                encoding="utf-8",
            )
            years.append({"year": year, "n": len(slim), "url": url})
        return Report("ghs", True, now_iso(), since=since, records=sum(y["n"] for y in years), notes=str(years), endpoint=URLS[2026])
    except Exception as e:
        return Report("ghs", False, now_iso(), since=since, error=str(e), endpoint=URLS[2026])
