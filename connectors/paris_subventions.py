"""Subventions aux associations — Ville de Paris (open data).

API: https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/subventions-associations-votees-
Licence: Licence Ouverte
Mise à jour: régulière (111k+ lignes observées).
"""
from __future__ import annotations
import urllib.parse
from .base import Report, http_get_json, write_json, write_csv, stamp_dir, RAW, NORM, ROOT, now_iso
from .registry import register

BASE = "https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/subventions-associations-votees-/records"


@register("paris_subventions")
def fetch(since: str | None = None) -> Report:
    year = int((since or "2024")[:4]) if since else 2024
    day = stamp_dir(RAW, "subventions")
    try:
        q = urllib.parse.urlencode({
            "select": "annee_budgetaire,sum(montant_vote) as tot,count(*) as n",
            "group_by": "annee_budgetaire",
            "order_by": "annee_budgetaire desc",
            "limit": 20,
        })
        by_year = http_get_json(f"{BASE}?{q}", timeout=90)
        q2 = urllib.parse.urlencode({
            "select": "nom_beneficiaire,numero_siret,objet_du_dossier,montant_vote,nature_de_la_subvention,direction,annee_budgetaire",
            "where": f"year(annee_budgetaire)={year}",
            "order_by": "montant_vote desc",
            "limit": 50,
        })
        top = http_get_json(f"{BASE}?{q2}", timeout=90)
        write_json(day / f"paris_by_year.json", by_year)
        write_json(day / f"paris_top_{year}.json", top)
        rows = top.get("results") or []
        write_json(NORM / "communes" / f"paris_subventions_top_{year}.json", {
            "meta": {"source": "Open Data Paris — subventions-associations-votees-", "url": BASE,
                     "annee": year, "fetched_at": now_iso(), "fiabilite": "vérifié",
                     "note": "Montants votés, pas forcément versés. Schéma proche SCDL mais champs Paris."},
            "par_annee": by_year.get("results"),
            "top": rows,
        })
        write_csv(NORM / "communes" / f"paris_subventions_top_{year}.csv", rows)
        return Report("paris_subventions", True, now_iso(), since=str(year), records=len(rows),
                      endpoint=BASE, notes=f"Top {len(rows)} subventions {year}; séries annuelles OK.")
    except Exception as e:
        return Report("paris_subventions", False, now_iso(), since=str(year), error=str(e), endpoint=BASE)
