"""UGAP — centrale d'achat publique.

Site : https://www.ugap.fr/ → TLS EOF depuis la box (pas de contournement : certificat/TLS toujours vérifié).
Catalogue et prix unitaires : NON ouverts (CADA : occultation au titre du secret des affaires).

Source alternative (open data, Licence Ouverte) : les marchés passés PAR l'UGAP comme acheteur
dans les DECP (SIREN 776056467), via l'API ODS de data.economie.gouv.fr :
  - decp-2022-marches-valides (2023–2026)
  - decp-v3-marches-valides (2019–2023)
Ce sont les marchés que l'UGAP conclut avec ses fournisseurs (valeurs maximales d'accords-cadres),
pas les prix revendus aux administrations.
"""
from __future__ import annotations
import urllib.parse

from .base import Report, http_get, http_get_json, now_iso, write_normalized, NORM, ROOT
from .registry import register

URL = "https://www.ugap.fr/"
SIREN = "776056467"
ODS = "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets"
DATASETS = ["decp-2022-marches-valides", "decp-v3-marches-valides"]


def _export(ds: str, **p):
    return http_get_json(f"{ODS}/{ds}/exports/json?{urllib.parse.urlencode(p)}", timeout=120, retries=2)


@register("ugap")
def fetch(since: str | None = None) -> Report:
    site_note = ""
    try:
        http_get(URL, timeout=20, retries=0)
        site_note = "site joignable"
    except Exception as e:  # noqa: BLE001
        site_note = f"site KO ({type(e).__name__})"
    try:
        rows = []
        w = f'startswith(acheteur_id,"{SIREN}")'
        if since:
            w += f" and datenotification>='{since[:4]}-01-01'"
        for ds in DATASETS:
            for r in _export(ds, select="count(*) as n_marches,sum(montant) as montant_declare_eur",
                             where=w, group_by="year(datenotification) as annee"):
                if r.get("annee"):
                    rows.append({"dataset": ds, **r})
        top = []
        for ds in DATASETS:
            for r in _export(ds, select="titulaire_id_1,count(*) as n,sum(montant) as montant", where=w,
                             group_by="titulaire_id_1", order_by="montant desc", limit=30):
                top.append({"dataset": ds, "titulaire_id": r["titulaire_id_1"], "n_marches": r["n"], "montant_declare_eur": r["montant"]})
        files = []
        files += write_normalized(NORM / "marches" / "ugap_marches_par_annee", rows, source="DECP (acheteur UGAP, SIREN 776056467)",
                                  url=f"{ODS}/{DATASETS[0]}/records", fiabilite="vérifié", unite="nombre / €",
                                  note="Marchés conclus PAR l'UGAP avec ses fournisseurs. Pas de prix catalogue. Montants = maxima d'accords-cadres.")
        files += write_normalized(NORM / "marches" / "ugap_top_fournisseurs", top, source="DECP (acheteur UGAP)",
                                  url=f"{ODS}/{DATASETS[0]}/records", fiabilite="vérifié", unite="€ déclarés",
                                  note="Top 30 titulaires par montant déclaré et par jeu.")
        n = sum(r["n_marches"] for r in rows)
        return Report("ugap", True, now_iso(), since=since, files=[str(p.relative_to(ROOT)) for p in files], records=n,
                      endpoint=f"{ODS}/{DATASETS[0]}", notes=f"{site_note} ; repli DECP : {n} marchés UGAP-acheteur.")
    except Exception as e:  # noqa: BLE001
        return Report("ugap", False, now_iso(), endpoint=URL, error=str(e), notes=site_note)
