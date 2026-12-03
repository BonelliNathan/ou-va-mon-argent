"""PLF Budget vert — dépenses fiscales (data.economie). --since : saute si le jeu n'a pas changé depuis."""
from __future__ import annotations
from .base import Report, http_get, ods_modified, unchanged_since, stamp_dir, RAW, ROOT, now_iso
from .registry import register

CSV = "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/plf-2026-budget-vert/exports/csv?use_labels=true"


@register("depenses_fiscales")
def fetch(since: str | None = None) -> Report:
    day = stamp_dir(RAW, "depenses_fiscales")
    try:
        mod = ods_modified(CSV)
        if unchanged_since(since, mod):
            return Report("depenses_fiscales", True, now_iso(), since=since, endpoint=CSV, notes=f"Inchangé depuis {since} (modifié {mod}).")
        raw = http_get(CSV, timeout=120, retries=3)
        p = day / "budget_vert.csv"
        p.write_bytes(raw)
        return Report("depenses_fiscales", True, now_iso(), since=since,
                      files=[str(p.relative_to(ROOT))], records=raw.count(b"\n"),
                      endpoint=CSV, notes="Budget vert PLF 2026 (~88 Md€ DF). Agrégats: data/fiscal/depenses_fiscales_plf2026.json")
    except Exception as e:
        return Report("depenses_fiscales", False, now_iso(), since=since, error=str(e), endpoint=CSV)
