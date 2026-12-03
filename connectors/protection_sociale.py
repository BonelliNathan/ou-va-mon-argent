"""DREES — Comptes de la protection sociale (data.gouv / data.drees)."""
from __future__ import annotations
import csv, json, urllib.request
from pathlib import Path
from .base import Report, write_json, stamp_dir, RAW, NORM, ROOT, now_iso
from .registry import register

CSV = "https://data.drees.solidarites-sante.gouv.fr/api/explore/v2.1/catalog/datasets/305_les-comptes-de-la-protection-sociale/exports/csv?use_labels=true"
OUT = NORM / "sante"


@register("protection_sociale")
def fetch(since: str | None = None) -> Report:
    day = stamp_dir(RAW, "protection_sociale")
    try:
        req = urllib.request.Request(CSV, headers={"User-Agent": "depenses-etat/0.6"})
        with urllib.request.urlopen(req, timeout=180) as r:
            raw = r.read()
        p = day / "protection_sociale.csv"
        p.write_bytes(raw)
        # refresh summary if vue exists
        summary = OUT / "vue_sante.json"
        notes = "CSV DREES téléchargé. Voir data/sante/vue_sante.json pour agrégats 2024 + ONDAM."
        return Report("protection_sociale", True, now_iso(), since=since,
                      files=[str(p.relative_to(ROOT))], records=raw.count(b"\n"),
                      endpoint=CSV, notes=notes)
    except Exception as e:
        return Report("protection_sociale", False, now_iso(), error=str(e), endpoint=CSV)
