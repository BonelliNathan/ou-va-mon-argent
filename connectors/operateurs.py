"""Opérateurs de l'État — PAP subventions (data.economie). --since : saute si le jeu n'a pas changé depuis."""
from __future__ import annotations
from .base import (Report, ods_paginate, ods_modified, unchanged_since, write_json, stamp_dir, RAW, ROOT, now_iso)
from .registry import register

API = "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/plf-2027-pap-operateurs-subventions-lfi-n-1-et-plf-n/records"


@register("operateurs")
def fetch(since: str | None = None) -> Report:
    day = stamp_dir(RAW, "operateurs")
    try:
        mod = ods_modified(API)
        if unchanged_since(since, mod):
            return Report("operateurs", True, now_iso(), since=since, endpoint=API, notes=f"Inchangé depuis {since} (modifié {mod}).")
        rows = list(ods_paginate(API, {}, page_size=100, max_rows=10_000, timeout=90))
        p = write_json(day / "subventions.json", rows)
        return Report("operateurs", True, now_iso(), since=since,
                      files=[str(p.relative_to(ROOT))], records=len(rows),
                      endpoint=API, notes=f"Modifié {mod}. Voir data/operateurs/vue_operateurs.json")
    except Exception as e:
        return Report("operateurs", False, now_iso(), since=since, error=str(e), endpoint=API)
