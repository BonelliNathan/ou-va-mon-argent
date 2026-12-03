"""PLF Budget vert — dépenses fiscales (data.economie)."""
from __future__ import annotations
import urllib.request
from .base import Report, write_json, stamp_dir, RAW, ROOT, now_iso
from .registry import register

CSV = "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/plf-2026-budget-vert/exports/csv?use_labels=true"


@register("depenses_fiscales")
def fetch(since: str | None = None) -> Report:
    day = stamp_dir(RAW, "depenses_fiscales")
    try:
        req = urllib.request.Request(CSV, headers={"User-Agent": "depenses-etat/0.6"})
        with urllib.request.urlopen(req, timeout=120) as r:
            raw = r.read()
        p = day / "budget_vert.csv"
        p.write_bytes(raw)
        return Report("depenses_fiscales", True, now_iso(), since=since,
                      files=[str(p.relative_to(ROOT))], records=raw.count(b"\n"),
                      endpoint=CSV, notes="Budget vert PLF 2026 (~88 Md€ DF). Agrégats: data/fiscal/depenses_fiscales_plf2026.json")
    except Exception as e:
        return Report("depenses_fiscales", False, now_iso(), error=str(e), endpoint=CSV)
