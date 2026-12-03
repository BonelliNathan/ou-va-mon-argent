"""Indicateur robuste d'offre unique par acheteur : marchés ≥ 40 000 €, hors « sans publicité ni mise en concurrence »,
hors marchés subséquents (objet contenant « subséquent »). Variante B (« hors_ac ») : en plus, hors toute ligne portant un
`idaccordcadre` (= marché subséquent rattaché à un accord-cadre : sur Resah 2025, 96,6 % d'offre unique avec idaccordcadre contre 36,0 % sans).
Les centrales d'achat publiques (UGAP, Resah, UniHA, CAIH, GCS Achats du Centre, CAPT, CANT, DAE) sont marquées `centrale` et exclues du taux national
de la variante B. Évite deux artefacts : micro-achats sous seuil (communes) et lignes
d'exécution d'accords-cadres (centrales d'achat). --since AAAA : année (défaut 2025). Un seul export ODS (aucune pagination)."""
from __future__ import annotations
import json
from collections import defaultdict

from .base import Report, ods_fetch_all, now_iso, since_year, write_json, NORM, ROOT
from .registry import register

API = "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/decp-2022-marches-valides/records"
SEUIL = 40_000
# SIREN vérifiés dans SIRENE (stock) par dénomination ; liste non exhaustive.
CENTRALES = {"776056467": "UGAP", "130005010": "Resah", "130002223": "UniHA (GCS)", "945267458": "UniHA", "800765794": "CAIH",
             "130016272": "GCS Achats du Centre", "512929514": "CAPT", "924435951": "CANT", "130022205": "DAE (État)"}
SPMC = "Marché passé sans publicité ni mise en concurrence préalable"


@register("decp_offre_unique_robuste")
def fetch(since: str | None = None) -> Report:
    year = since_year(since, 2025)
    try:
        rows = ods_fetch_all(API, {"select": "acheteur_id,offresrecues,montant,procedure,objet,idaccordcadre",
                                   "where": f"year(datenotification)={year} and offresrecues!='MQ NC'"}, bulk_threshold=0)
        agg = defaultdict(lambda: [0, 0])
        agg_b = defaultdict(lambda: [0, 0])
        kept = 0
        for r in rows:
            if not str(r.get("offresrecues")).isdigit():
                continue
            if (r.get("montant") or 0) < SEUIL or r.get("procedure") == SPMC or "subséquent" in (r.get("objet") or "").lower() or "subsequent" in (r.get("objet") or "").lower():
                continue
            kept += 1
            a = agg[str(r["acheteur_id"])]
            a[0] += 1
            a[1] += 1 if r["offresrecues"] == "1" else 0
            if (r.get("idaccordcadre") or "CDL") not in ("CDL", ""):
                continue
            b = agg_b[str(r["acheteur_id"])]
            b[0] += 1
            b[1] += 1 if r["offresrecues"] == "1" else 0
        def cen(k):
            return CENTRALES.get(k[:9])
        res = {}
        for k, v in agg.items():
            if v[0] < 20:
                continue
            b = agg_b.get(k, [0, 0])
            res[k] = {"n": v[0], "unique": v[1], "taux_pct": round(100 * v[1] / v[0], 1), "n_hors_ac": b[0],
                      "taux_hors_ac_pct": round(100 * b[1] / b[0], 1) if b[0] >= 20 else None, "centrale": cen(k)}
        nb = [sum(v[0] for k, v in agg_b.items() if not cen(k)), sum(v[1] for k, v in agg_b.items() if not cen(k))]
        nat_b = round(100 * nb[1] / max(1, nb[0]), 1)
        nat_all_b = round(100 * sum(v[1] for v in agg_b.values()) / max(1, sum(v[0] for v in agg_b.values())), 1)
        nat = round(100 * sum(v[1] for v in agg.values()) / max(1, sum(v[0] for v in agg.values())), 1)
        p = write_json(NORM / "marches" / f"decp_offre_unique_robuste_{year}.json", {
            "meta": {"annee": year, "fetched_at": now_iso(), "source": "DECP decp-2022-marches-valides", "fiabilite": "vérifié (calcul local)",
                     "definition": f"marchés ≥ {SEUIL} € hors SPMC et hors objets « subséquent » ; acheteurs ≥ 20 marchés retenus",
                     "marches_retenus": kept, "taux_national_pct": nat, "taux_national_hors_ac_hors_centrales_pct": nat_b, "taux_national_hors_ac_pct": nat_all_b, "marches_hors_ac_hors_centrales": nb[0], "centrales": CENTRALES}, "acheteurs": res})
        return Report("decp_offre_unique_robuste", True, now_iso(), since=str(year), records=len(res), files=[str(p.relative_to(ROOT))], endpoint=API)
    except Exception as e:  # noqa: BLE001
        return Report("decp_offre_unique_robuste", False, now_iso(), since=str(year), error=str(e), endpoint=API)
