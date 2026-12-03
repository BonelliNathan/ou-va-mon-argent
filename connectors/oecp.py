"""Observatoire économique de la commande publique (OECP).

Page DAJ : https://www.economie.gouv.fr/daj/observatoire-economique-commande-publique → 403 depuis la box
(pas de contournement). Les recensements OECP sont publiés en PDF.

Sources alternatives ouvertes (data.economie.gouv.fr, API ODS, Licence Ouverte) :
  1. marches-publics-conclus-recenses-sur-la-plateforme-des-achats-de-letat-  (PLACE, marchés de l'État depuis 2013)
  2. projets-dachats-publics  (programmation des achats à venir)
  3. DECP consolidées → voir connecteur decp_ods (couverture toutes administrations).
Produit : agrégats par année (n, montant, part PME) et par entité publique pour PLACE.
"""
from __future__ import annotations
import urllib.parse

from .base import Report, http_get, http_get_json, now_iso, write_normalized, NORM, ROOT
from .registry import register

URL = "https://www.economie.gouv.fr/daj/observatoire-economique-commande-publique"
ODS = "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets"
PLACE = "marches-publics-conclus-recenses-sur-la-plateforme-des-achats-de-letat-"
PROJETS = "projets-dachats-publics"


def _export(ds: str, **p):
    return http_get_json(f"{ODS}/{ds}/exports/json?{urllib.parse.urlencode(p)}", timeout=120, retries=2)


@register("oecp")
def fetch(since: str | None = None) -> Report:
    try:
        http_get(URL, timeout=20, retries=0)
        site = "page DAJ joignable"
    except Exception as e:  # noqa: BLE001
        site = f"page DAJ KO ({str(e)[:40]})"
    try:
        w = f"annee_de_notification>='{since[:4]}'" if since else "annee_de_notification>='2013'"
        par_an = _export(PLACE, select="count(*) as n_marches,sum(montant) as montant_eur", where=w,
                         group_by="annee_de_notification as annee", order_by="annee")
        pme = {r["annee"]: r["n"] for r in _export(PLACE, select="count(*) as n", where=w + " and attributaire_est_une_pme='Oui'",
                                                         group_by="annee_de_notification as annee")}
        for r in par_an:
            n_pme = pme.get(r["annee"])
            r["annee"] = str(r["annee"])[:4]
            # Champ PME vide après 2014 dans PLACE : None plutôt qu'un faux 0 %.
            r["n_pme"] = n_pme
            r["part_pme_pct"] = round(100 * n_pme / r["n_marches"], 1) if n_pme and r["n_marches"] else None
        entites = _export(PLACE, select="count(*) as n_marches,sum(montant) as montant_eur", where=w,
                          group_by="entite_publique", order_by="montant_eur desc", limit=40)
        attributaires = _export(PLACE, select="count(*) as n_marches,sum(montant) as montant_eur", where=w,
                                group_by="nom_attributaire,siret_attributaire", order_by="n_marches desc", limit=50)
        projets = _export(PROJETS, select="count(*) as n", group_by="montant_estime_du_marche,statut")
        files = []
        src = f"PLACE — {PLACE} (data.economie.gouv.fr)"
        u = f"{ODS}/{PLACE}/records"
        files += write_normalized(NORM / "marches" / "place_etat_par_annee", par_an, source=src, url=u, fiabilite="vérifié",
                                  unite="nombre / €", note="Marchés de l'État recensés sur PLACE. Montant = montant notifié/estimé.")
        files += write_normalized(NORM / "marches" / "place_etat_par_entite", entites, source=src, url=u, fiabilite="vérifié", unite="nombre / €")
        files += write_normalized(NORM / "marches" / "place_etat_top_attributaires", attributaires, source=src, url=u, fiabilite="vérifié", unite="nombre / €")
        files += write_normalized(NORM / "marches" / "projets_achats_publics_tranches", projets, source=f"{PROJETS} (data.economie.gouv.fr)",
                                  url=f"{ODS}/{PROJETS}/records", fiabilite="vérifié", unite="nombre", note="Tranches de montant estimé (texte).")
        n = sum(r["n_marches"] for r in par_an)
        return Report("oecp", True, now_iso(), since=since, files=[str(p.relative_to(ROOT)) for p in files], records=n,
                      endpoint=u, notes=f"{site} ; repli PLACE : {n} marchés État.")
    except Exception as e:  # noqa: BLE001
        return Report("oecp", False, now_iso(), endpoint=URL, error=str(e), notes=site)
