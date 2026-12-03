"""Opérateurs de l'État — PAP subventions (data.economie)."""
from __future__ import annotations
import json, urllib.request
from .base import Report, write_json, stamp_dir, RAW, ROOT, now_iso
from .registry import register

API = "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/plf-2027-pap-operateurs-subventions-lfi-n-1-et-plf-n/records"


@register("operateurs")
def fetch(since: str | None = None) -> Report:
    day = stamp_dir(RAW, "operateurs")
    try:
        rows=[]; offset=0
        while True:
            req = urllib.request.Request(f"{API}?limit=100&offset={offset}", headers={"User-Agent": "depenses-etat/0.6"})
            with urllib.request.urlopen(req, timeout=90) as r:
                d = json.loads(r.read())
            batch = d.get("results") or []
            rows.extend(batch)
            if len(batch) < 100: break
            offset += 100
        p = write_json(day / "subventions.json", rows)
        return Report("operateurs", True, now_iso(), since=since,
                      files=[str(p.relative_to(ROOT))], records=len(rows),
                      endpoint=API, notes="Voir data/operateurs/vue_operateurs.json")
    except Exception as e:
        return Report("operateurs", False, now_iso(), error=str(e), endpoint=API)
