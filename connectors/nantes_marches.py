"""Marchés publics Nantes Métropole / Ville (open data)."""
from __future__ import annotations
import json
from .base import Report, http_get_json, write_json, stamp_dir, RAW, NORM, ROOT, now_iso
from .registry import register

DATASETS = {
    "2025": "244400404_marches-publics-conclus-2025-nantes",
    "2024": "244400404_marches-publics-conclus-2024-nantes",
    "2023": "244400404_marches-publics-conclus-2023-nantes",
    "2022": "244400404_marches-publics-conclus-2022-nantes",
}
BASE = "https://data.nantesmetropole.fr/api/explore/v2.1/catalog/datasets"


@register("nantes_marches")
def fetch(since: str | None = None) -> Report:
    day = stamp_dir(RAW, "nantes_marches")
    try:
        counts = {}
        for year, ds in DATASETS.items():
            if since and year < str(since)[:4]:
                continue  # --since : millésimes antérieurs ignorés
            d = http_get_json(f"{BASE}/{ds}/records?limit=0", timeout=60, retries=3)
            counts[year] = d.get("total_count")
        p = write_json(day / "counts.json", counts)
        out = NORM / "departements" / "44" / "nantes_counts_live.json"
        write_json(out, {"fetched_at": now_iso(), "counts": counts})
        return Report(
            "nantes_marches", True, now_iso(), since=since,
            files=[str(p.relative_to(ROOT))],
            records=sum(int(v or 0) for v in counts.values()),
            endpoint=BASE,
            notes="Comptes par millésime; dumps détaillés dans data/departements/44/nantes/",
        )
    except Exception as e:
        return Report("nantes_marches", False, now_iso(), error=str(e), endpoint=BASE)
