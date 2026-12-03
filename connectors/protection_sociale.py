"""DREES — Comptes de la protection sociale (data.gouv / data.drees)."""
from __future__ import annotations
from .base import Report, http_get, ods_modified, unchanged_since, write_json, stamp_dir, RAW, NORM, ROOT, now_iso
from .registry import register

CSV = "https://data.drees.solidarites-sante.gouv.fr/api/explore/v2.1/catalog/datasets/305_les-comptes-de-la-protection-sociale/exports/csv?use_labels=true"
OUT = NORM / "sante"


@register("protection_sociale")
def fetch(since: str | None = None) -> Report:
    day = stamp_dir(RAW, "protection_sociale")
    try:
        mod = ods_modified(CSV)
        if unchanged_since(since, mod):
            return Report("protection_sociale", True, now_iso(), since=since, endpoint=CSV, notes=f"Inchangé depuis {since} (modifié {mod}).")
        raw = http_get(CSV, timeout=180, retries=3)
        p = day / "protection_sociale.csv"
        p.write_bytes(raw)
        # refresh summary if vue exists
        summary = OUT / "vue_sante.json"
        notes = "CSV DREES téléchargé. Voir data/sante/vue_sante.json pour agrégats 2024 + ONDAM."
        return Report("protection_sociale", True, now_iso(), since=since,
                      files=[str(p.relative_to(ROOT))], records=raw.count(b"\n"),
                      endpoint=CSV, notes=notes)
    except Exception as e:
        return Report("protection_sociale", False, now_iso(), since=since, error=str(e), endpoint=CSV)
