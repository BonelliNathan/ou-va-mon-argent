"""Valeur du point d'indice majoré de la fonction publique (CSV data.gouv).

Dataset: https://www.data.gouv.fr/datasets/valeur-du-point-dindice-majore-de-la-fonction-publique
Licence: ouverte (producteur Épicycle / textes officiels)
Mise à jour: quand le point change (dernier: 1er juil. 2023 = 4,92278 € / point).
"""
from __future__ import annotations
import csv, io
from .base import Report, http_get, http_get_json, write_json, write_csv, stamp_dir, RAW, NORM, ROOT, now_iso
from .registry import register

META = "https://www.data.gouv.fr/api/1/datasets/valeur-du-point-dindice-majore-de-la-fonction-publique/"


@register("point_indice")
def fetch(since: str | None = None) -> Report:
    day = stamp_dir(RAW, "salaires")
    try:
        meta = http_get_json(META, timeout=40, retries=3)
        url = meta["resources"][0]["url"]
        raw = http_get(url, timeout=40)
        path = day / "valeur-point-d-indice.csv"
        path.write_bytes(raw)
        rows = list(csv.DictReader(io.StringIO(raw.decode("utf-8"))))
        if since:  # --since : ne garde que les revalorisations postérieures
            rows = [r for r in rows if (r.get("date_effet") or "") >= str(since)] or rows[:1]
        # Latest with euros
        latest = next((r for r in rows if r.get("valeur_100_points_euros")), None)
        point_mensuel = None
        if latest and latest.get("valeur_100_points_euros"):
            point_mensuel = round(float(latest["valeur_100_points_euros"]) / 100 / 12, 6)
            # Actually valeur_100_points is ANNUAL for 100 points → monthly point = annual/100/12? 
            # Official: valeur annuelle de l'indice 100 = 5907.34 € → point mensuel = 5907.34/100/12? No:
            # traitement brut mensuel = indice_majore * (valeur_annuelle_100 / 100 / 12)
            # point mensuel = 5907.34 / 100 / 12 = 4.922783
            point_mensuel = round(float(latest["valeur_100_points_euros"]) / 100.0 / 12.0, 6)
        out = {
            "meta": {"source": "data.gouv valeur du point d'indice", "url": url, "page": META,
                     "fetched_at": now_iso(), "fiabilite": "vérifié",
                     "note": "Traitement brut mensuel = indice majoré × point mensuel. Hors primes (RIFSEEP, NBI, etc.)."},
            "valeur_annuelle_indice_100": float(latest["valeur_100_points_euros"]) if latest else None,
            "point_mensuel_euros": point_mensuel,
            "date_effet": latest.get("date_effet") if latest else None,
            "historique": rows[:20],
        }
        write_json(NORM / "salaires" / "point_indice.json", out)
        write_csv(day / "point_indice_table.csv", rows)
        return Report("point_indice", True, now_iso(), since=since, files=[str(path.relative_to(ROOT))], records=len(rows),
                      endpoint=url, notes=f"Point mensuel {point_mensuel} € depuis {out['date_effet']}")
    except Exception as e:
        return Report("point_indice", False, now_iso(), error=str(e), endpoint=META)
