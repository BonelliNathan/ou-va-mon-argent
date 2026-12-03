"""HATVP — liste des déclarations publiées (CSV).

URL: https://www.hatvp.fr/livraison/opendata/liste.csv
Licence: Licence Ouverte
Mise à jour: environ hebdomadaire
Pas d'API paramétrable: fichier plat. declarations.xml est volumineux (~80 Mo+).
"""
from __future__ import annotations
import csv, io
from collections import Counter
from .base import Report, http_get, write_json, write_csv, stamp_dir, RAW, NORM, ROOT, now_iso
from .registry import register

URL = "https://www.hatvp.fr/livraison/opendata/liste.csv"


@register("hatvp")
def fetch(since: str | None = None) -> Report:
    day = stamp_dir(RAW, "hatvp")
    try:
        raw = http_get(URL, timeout=120)
        path = day / "liste.csv"
        path.write_bytes(raw)
        text = raw.decode("utf-8")
        rows = list(csv.DictReader(io.StringIO(text), delimiter=";"))
        # Filter if since provided (date_depot or date_publication)
        if since:
            rows = [r for r in rows if (r.get("date_depot") or r.get("date_publication") or "") >= since]
        summary = {
            "meta": {"source": "HATVP liste.csv", "url": URL, "fetched_at": now_iso(), "licence": "Licence Ouverte",
                     "fiabilite": "vérifié", "note": "Liste des déclarations, pas les montants de salaire. Patrimoine/intérêts dans XML séparé."},
            "n": len(rows),
            "par_mandat": Counter(r.get("type_mandat") for r in rows).most_common(),
            "par_document": Counter(r.get("type_document") for r in rows).most_common(),
        }
        write_json(day / "summary.json", summary)
        write_json(NORM / "salaires" / "hatvp_liste_summary.json", summary)
        # keep a light CSV sample of elected locals
        elus = [r for r in rows if r.get("type_mandat") in ("commune", "departement", "region", "epci")][:500]
        write_csv(NORM / "salaires" / "hatvp_elus_sample.csv", elus)
        return Report("hatvp", True, now_iso(), since=since, files=[str(path.relative_to(ROOT))],
                      records=len(rows), endpoint=URL)
    except Exception as e:
        return Report("hatvp", False, now_iso(), since=since, error=str(e), endpoint=URL)
